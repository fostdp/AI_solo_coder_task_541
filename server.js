const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const PNGICCEmber = require('./utils/pngICCEmbedder');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const DB_PATH = './butterfly_wing.db';

function checkAndMigrateDatabase(db, callback) {
  db.get("PRAGMA table_info(wing_parameters)", [], (err, row) => {
    if (err) {
      callback(err);
      return;
    }
    
    if (!row) {
      callback(null, true);
      return;
    }
    
    db.all("PRAGMA table_info(wing_parameters)", [], (err, columns) => {
      if (err) {
        callback(err);
        return;
      }
      
      const needsMigration = columns.some(col => 
        (col.name === 'layer_spacing' && col.type !== 'DOUBLE') ||
        (col.name === 'refractive_index' && col.type !== 'DOUBLE') ||
        (col.name === 'observation_angle' && col.type !== 'DOUBLE')
      );
      
      callback(null, needsMigration);
    });
  });
}

function performMigration(db, callback) {
  console.log('🔄 执行数据库迁移: REAL → DOUBLE');
  
  const backupPath = `./butterfly_wing_backup_${Date.now()}.db`;
  fs.copyFileSync(DB_PATH, backupPath);
  console.log('📦 数据库备份已创建:', backupPath);
  
  db.serialize(() => {
    db.run('PRAGMA foreign_keys = OFF');
    
    db.run(`CREATE TABLE wing_parameters_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_name TEXT NOT NULL,
      layer_spacing DOUBLE NOT NULL DEFAULT 200.0,
      refractive_index DOUBLE NOT NULL DEFAULT 1.55,
      layers_count INTEGER NOT NULL DEFAULT 6,
      observation_angle DOUBLE NOT NULL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`INSERT INTO wing_parameters_new 
            SELECT id, template_name, layer_spacing, refractive_index, 
                   layers_count, observation_angle, created_at 
            FROM wing_parameters`);
    
    db.run('DROP TABLE wing_parameters');
    db.run('ALTER TABLE wing_parameters_new RENAME TO wing_parameters');
    
    db.run(`CREATE TABLE screenshots_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parameter_id INTEGER,
      image_data TEXT NOT NULL,
      color_profile TEXT DEFAULT 'sRGB',
      gamma DOUBLE DEFAULT 2.2,
      icc_embedded INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parameter_id) REFERENCES wing_parameters(id)
    )`);
    
    db.run(`INSERT INTO screenshots_new (id, parameter_id, image_data, color_profile, gamma, created_at)
            SELECT id, parameter_id, image_data, color_profile, gamma, created_at FROM screenshots`);
    
    db.run('DROP TABLE screenshots');
    db.run('ALTER TABLE screenshots_new RENAME TO screenshots');
    
    db.run('PRAGMA foreign_keys = ON', (err) => {
      if (err) {
        callback(err);
        return;
      }
      console.log('✅ 数据库迁移完成');
      callback(null);
    });
  });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('数据库连接错误:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
    
    checkAndMigrateDatabase(db, (err, needsMigration) => {
      if (err) {
        console.error('检查数据库状态失败:', err);
        return;
      }
      
      if (needsMigration) {
        performMigration(db, (err) => {
          if (err) {
            console.error('数据库迁移失败:', err);
          }
        });
      } else {
        console.log('✅ 数据库已使用DOUBLE精度');
      }
    });
    
    initDatabase();
  }
});

function initDatabase() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS wing_parameters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_name TEXT NOT NULL,
      layer_spacing DOUBLE NOT NULL DEFAULT 200.0,
      refractive_index DOUBLE NOT NULL DEFAULT 1.55,
      layers_count INTEGER NOT NULL DEFAULT 6,
      observation_angle DOUBLE NOT NULL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS screenshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parameter_id INTEGER,
      image_data TEXT NOT NULL,
      color_profile TEXT DEFAULT 'sRGB',
      gamma DOUBLE DEFAULT 2.2,
      icc_embedded INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parameter_id) REFERENCES wing_parameters(id)
    )`);

    console.log('数据库表初始化完成');
  });
}

function ensurePrecision(value, decimals = 6) {
  return Number(parseFloat(value).toFixed(decimals));
}

app.get('/api/parameters', (req, res) => {
  db.all('SELECT * FROM wing_parameters ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const result = rows.map(row => ({
      ...row,
      layer_spacing: ensurePrecision(row.layer_spacing, 3),
      refractive_index: ensurePrecision(row.refractive_index, 6),
      observation_angle: ensurePrecision(row.observation_angle, 3)
    }));
    
    res.json({ parameters: result });
  });
});

app.post('/api/parameters', (req, res) => {
  const { template_name, layer_spacing, refractive_index, layers_count, observation_angle } = req.body;
  
  const params = {
    template_name: template_name || 'morpho',
    layer_spacing: ensurePrecision(layer_spacing || 200.0, 3),
    refractive_index: ensurePrecision(refractive_index || 1.55, 6),
    layers_count: parseInt(layers_count) || 6,
    observation_angle: ensurePrecision(observation_angle || 0.0, 3)
  };
  
  db.run(
    `INSERT INTO wing_parameters 
     (template_name, layer_spacing, refractive_index, layers_count, observation_angle)
     VALUES (?, ?, ?, ?, ?)`,
    [params.template_name, params.layer_spacing, params.refractive_index, params.layers_count, params.observation_angle],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ 
        id: this.lastID, 
        message: '参数保存成功',
        parameters: params
      });
    }
  );
});

app.get('/api/screenshots', (req, res) => {
  db.all('SELECT * FROM screenshots ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ screenshots: rows });
  });
});

app.post('/api/screenshots', (req, res) => {
  const { parameter_id, image_data, embed_icc } = req.body;
  
  let finalImageData = image_data;
  let iccEmbedded = 0;
  
  if (embed_icc && image_data.startsWith('data:image/png;base64,')) {
    try {
      finalImageData = PNGICCEmber.embedSRGBProfile(image_data);
      iccEmbedded = 1;
      console.log('✅ sRGB ICC配置文件已嵌入截图');
    } catch (error) {
      console.warn('⚠ ICC配置文件嵌入失败，使用原始图片:', error.message);
    }
  }
  
  db.run(
    `INSERT INTO screenshots (parameter_id, image_data, color_profile, gamma, icc_embedded) VALUES (?, ?, ?, ?, ?)`,
    [parameter_id, finalImageData, 'sRGB', 2.2, iccEmbedded],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ 
        id: this.lastID, 
        message: '截图保存成功',
        color_profile: 'sRGB',
        gamma: 2.2,
        icc_embedded: iccEmbedded === 1
      });
    }
  );
});

app.delete('/api/parameters/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM screenshots WHERE parameter_id = ?', [id], (err) => {
    if (err) {
      console.warn('删除关联截图失败:', err.message);
    }
  });
  
  db.run('DELETE FROM wing_parameters WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: '删除成功', deleted: this.changes });
  });
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    version: '1.0.0',
    features: {
      precision_control: 'enabled',
      color_profile: 'sRGB',
      gamma_correction: 2.2,
      reflectance_clamping: 'enabled'
    }
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`蝴蝶翅膀结构色模拟服务器运行在 http://localhost:${PORT}`);
  console.log(`浮点数精度控制已启用`);
  console.log(`sRGB颜色配置已启用`);
});
