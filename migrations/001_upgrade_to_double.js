const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'butterfly_wing.db');
const backupPath = path.join(__dirname, '..', `butterfly_wing_backup_${Date.now()}.db`);

console.log('🚀 开始数据库迁移 - 将REAL字段升级为DOUBLE精度');
console.log('='.repeat(60));

const fs = require('fs');

if (fs.existsSync(dbPath)) {
    console.log('📦 备份原数据库...');
    fs.copyFileSync(dbPath, backupPath);
    console.log('✅ 备份完成:', backupPath);
}

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ 数据库连接失败:', err.message);
        process.exit(1);
    }
    console.log('✅ 数据库连接成功');
});

db.serialize(() => {
    console.log('\n📝 执行迁移步骤...');
    
    db.run('PRAGMA foreign_keys = OFF');
    
    console.log('1/4 创建新的wing_parameters表 (DOUBLE精度)...');
    db.run(`CREATE TABLE IF NOT EXISTS wing_parameters_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_name TEXT NOT NULL,
      layer_spacing DOUBLE NOT NULL DEFAULT 200.0,
      refractive_index DOUBLE NOT NULL DEFAULT 1.55,
      layers_count INTEGER NOT NULL DEFAULT 6,
      observation_angle DOUBLE NOT NULL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    console.log('2/4 迁移数据到新表...');
    db.run(`INSERT INTO wing_parameters_new 
            SELECT id, template_name, layer_spacing, refractive_index, 
                   layers_count, observation_angle, created_at 
            FROM wing_parameters`);
    
    console.log('3/4 删除旧表...');
    db.run('DROP TABLE IF EXISTS wing_parameters');
    
    console.log('4/4 重命名新表...');
    db.run('ALTER TABLE wing_parameters_new RENAME TO wing_parameters');
    
    console.log('\n🔄 更新screenshots表的gamma字段为DOUBLE...');
    db.run(`CREATE TABLE IF NOT EXISTS screenshots_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parameter_id INTEGER,
      image_data TEXT NOT NULL,
      color_profile TEXT DEFAULT 'sRGB',
      gamma DOUBLE DEFAULT 2.2,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parameter_id) REFERENCES wing_parameters(id)
    )`);
    
    db.run(`INSERT INTO screenshots_new SELECT * FROM screenshots`);
    db.run('DROP TABLE IF EXISTS screenshots');
    db.run('ALTER TABLE screenshots_new RENAME TO screenshots');
    
    db.run('PRAGMA foreign_keys = ON');
    
    console.log('\n✅ 数据库迁移完成！');
    console.log('='.repeat(60));
    console.log('📊 迁移摘要:');
    console.log('   - wing_parameters.layer_spacing: REAL → DOUBLE');
    console.log('   - wing_parameters.refractive_index: REAL → DOUBLE');
    console.log('   - wing_parameters.observation_angle: REAL → DOUBLE');
    console.log('   - screenshots.gamma: REAL → DOUBLE');
    console.log('\n💾 原数据库已备份到:', backupPath);
    
    db.all('SELECT COUNT(*) as count FROM wing_parameters', [], (err, row) => {
        if (!err) {
            console.log('📋 迁移的参数记录数:', row[0].count);
        }
    });
    
    db.all('SELECT COUNT(*) as count FROM screenshots', [], (err, row) => {
        if (!err) {
            console.log('📋 迁移的截图记录数:', row[0].count);
        }
        db.close();
    });
});
