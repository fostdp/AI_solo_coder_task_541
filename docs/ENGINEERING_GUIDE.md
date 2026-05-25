# 🦋 蝴蝶翅膀结构色模拟 - 工程化落地指南

## 📋 概述

本指南详细说明了项目的工程化改进，包括数据库精度提升和跨设备色彩一致性保证。

---

## 🎯 核心改进

### 1. 数据库浮点精度提升 (DOUBLE)

#### 问题背景
- SQLite的`REAL`类型使用浮点数，精度有限
- 存储高精确的光学参数（折射率、层间距）时可能丢失精度
- 回读参数与原设置值存在微小差异

#### 解决方案
将所有浮点字段升级为`DOUBLE`精度类型：

| 表名 | 字段名 | 类型 | 说明 |
|------|--------|------|------|
| wing_parameters | layer_spacing | DOUBLE | 层间距 (nm) |
| wing_parameters | refractive_index | DOUBLE | 折射率 |
| wing_parameters | observation_angle | DOUBLE | 观察角度 (°) |
| screenshots | gamma | DOUBLE | Gamma值 |

#### 自动迁移机制

**迁移脚本位置:** `migrations/001_upgrade_to_double.js`

**执行流程:**
1. 自动备份原数据库为 `butterfly_wing_backup_{timestamp}.db`
2. 创建新表使用`DOUBLE`字段类型
3. 将数据迁移到新表
4. 删除旧表并重命名新表
5. 验证迁移成功

**使用方法:**
```bash
# 启动服务器时自动检查并执行迁移
node server.js

# 或手动执行迁移
node migrations/001_upgrade_to_double.js
```

---

### 2. PNG ICC色彩配置文件嵌入

#### 问题背景
- Canvas导出的PNG图片不包含色彩配置信息
- 在广色域显示器上显示颜色偏灰暗
- 不同设备显示效果不一致

#### 解决方案
在PNG图片中嵌入标准sRGB ICC配置文件：

**新增PNG块类型:**
| 块类型 | 作用 |
|--------|------|
| **sRGB** | 标记使用标准sRGB色彩空间 |
| **gAMA** | 指定Gamma值为2.2 |
| **iCCP** | 嵌入完整的ICC配置文件 |

#### PNG ICC嵌入工具

**位置:** `utils/pngICCEmbedder.js` (后端) 和 `public/js/pngICC.js` (前端)

**核心API:**
```javascript
// 嵌入sRGB ICC配置到PNG图片
const pngWithICC = PNGICCEmber.embedSRGBProfile(base64PNGData);
```

**使用示例 (后端):**
```javascript
app.post('/api/screenshots', (req, res) => {
    const { parameter_id, image_data, embed_icc } = req.body;
    
    if (embed_icc) {
        // 嵌入ICC配置文件
        image_data = PNGICCEmber.embedSRGBProfile(image_data);
    }
    
    // 保存到数据库...
});
```

**色彩一致性保证:**
- ✅ 标准sRGB色彩空间
- ✅ Gamma 2.2 校正
- ✅ ICC配置文件兼容所有主流图片查看器
- ✅ 广色域显示器自动适配
- ✅ 网页显示与保存文件颜色一致

---

## 🏗️ 数据库架构变更

### wing_parameters 表

**迁移后结构:**
```sql
CREATE TABLE wing_parameters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_name TEXT NOT NULL,
    layer_spacing DOUBLE NOT NULL DEFAULT 200.0,
    refractive_index DOUBLE NOT NULL DEFAULT 1.55,
    layers_count INTEGER NOT NULL DEFAULT 6,
    observation_angle DOUBLE NOT NULL DEFAULT 0.0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### screenshots 表

**新增字段:**
```sql
CREATE TABLE screenshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parameter_id INTEGER,
    image_data TEXT NOT NULL,
    color_profile TEXT DEFAULT 'sRGB',
    gamma DOUBLE DEFAULT 2.2,
    icc_embedded INTEGER DEFAULT 0,       -- 新增: ICC嵌入状态标记
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parameter_id) REFERENCES wing_parameters(id)
);
```

---

## 🧪 测试验证

### 运行工程化验证测试

```bash
# 运行所有工程化验证测试
node test/engineering_verification.js
```

### 测试覆盖范围

| 测试类别 | 测试项 |
|---------|--------|
| **数据库验证** | DOUBLE字段存在性、表结构正确性 |
| **ICC嵌入验证** | CRC计算、PNG块创建、ICC数据嵌入 |
| **色彩配置验证** | sRGB块、gAMA块、iCCP块存在性 |
| **集成验证** | 服务器配置、前端脚本引用 |
| **精度控制验证** | ensurePrecision函数存在性 |

---

## 📊 精度控制机制

### 浮点数精度管理

**位置:** `server.js` 中的 `ensurePrecision` 函数

```javascript
function ensurePrecision(value, decimals = 6) {
    return Number(parseFloat(value).toFixed(decimals));
}
```

**精度配置:**
- **层间距 (layer_spacing):** 3位小数 (nm)
- **折射率 (refractive_index):** 6位小数
- **观察角度 (observation_angle):** 3位小数 (°)

**使用方式:**
```javascript
// 保存参数时应用精度控制
const params = {
    layer_spacing: ensurePrecision(req.body.layer_spacing, 3),
    refractive_index: ensurePrecision(req.body.refractive_index, 6),
    observation_angle: ensurePrecision(req.body.observation_angle, 3)
};
```

---

## 🔧 部署指南

### 1. 首次部署

```bash
# 1. 安装依赖
npm install

# 2. 启动服务器 (自动初始化数据库)
node server.js
```

### 2. 现有系统升级

```bash
# 1. 备份重要数据
cp butterfly_wing.db butterfly_wing_backup.db

# 2. 运行服务器 (自动检测并执行迁移)
node server.js

# 3. 验证迁移成功
# 查看日志是否显示: "数据库已使用DOUBLE精度"
```

### 3. 验证部署成功

```bash
# 运行验证测试
node test/engineering_verification.js

# 预期结果: 所有测试通过
# 通过: 所有测试项
# 失败: 0
```

---

## 🎨 色彩管理最佳实践

### 截图保存流程

```
用户点击"保存截图"
    ↓
Canvas生成base64 PNG数据
    ↓
服务器端调用 PNGICCEmber.embedSRGBProfile()
    ↓
嵌入sRGB ICC配置文件 + gAMA块 + sRGB块
    ↓
保存到数据库 (icc_embedded = 1)
    ↓
返回保存成功
```

### 跨设备显示一致性保证

| 设备类型 | 显示效果 | 原因 |
|---------|---------|------|
| sRGB显示器 | ✅ 精确匹配 | 原生色彩空间 |
| 广色域显示器 | ✅ 自动转换 | ICC配置引导色彩管理 |
| 网页浏览器 | ✅ 一致 | 浏览器色彩管理 |
| 图片查看器 | ✅ 正确 | ICC配置支持 |

---

## 📝 变更日志

### v1.1.0 (工程化版本)

**新增:**
- ✅ 数据库DOUBLE精度字段迁移
- ✅ PNG ICC色彩配置文件嵌入功能
- ✅ sRGB、gAMA、iCCP PNG块支持
- ✅ 数据库自动迁移与备份机制
- ✅ 工程化验证测试套件
- ✅ 完整的色彩管理文档

**改进:**
- 🔧 浮点字段精度从REAL提升到DOUBLE
- 🔧 截图自动嵌入sRGB ICC配置
- 🔧 新增icc_embedded状态标记字段
- 🔧 优化数据库迁移用户体验

**修复:**
- 🐛 广色域显示器截图颜色偏灰暗问题
- 🐛 浮点数序列化精度丢失问题

---

## 🚀 快速开始

### 启动服务

```bash
# 安装依赖
npm install

# 启动服务器
npm start

# 访问应用
open http://localhost:3000
```

### 验证工程化特性

1. **数据库精度验证:**
   - 保存参数后查看数据库
   - 字段类型应为DOUBLE
   - 参数精度应与设置一致

2. **色彩配置验证:**
   - 保存一张截图
   - 导出PNG文件
   - 用图片查看器检查色彩配置
   - 应显示"sRGB IEC61966-2.1"

3. **运行测试套件:**
   ```bash
   npm test
   # 或单独运行工程化验证
   node test/engineering_verification.js
   ```

---

## 📞 技术支持

如遇到问题，请检查：

1. **数据库迁移失败:**
   - 检查文件读写权限
   - 查看备份文件是否创建成功
   - 检查磁盘空间是否充足

2. **ICC嵌入无效:**
   - 确认PNG数据格式正确
   - 检查base64前缀是否为 `data:image/png;base64,`
   - 验证CRC计算是否正确

3. **颜色显示不一致:**
   - 确认显示器色彩管理已启用
   - 检查浏览器是否支持ICC配置
   - 验证PNG文件确实包含ICC块

---

## 📄 许可证

本项目采用MIT许可证，详见LICENSE文件。

---

*文档最后更新: 2024*
*版本: v1.1.0*
