# 蝴蝶翅膀结构色模拟 - 光学模型架构重构

## 📋 重构概述

基于原始代码中将单层薄膜和多层膜计算分离在不同函数中，难以组合调用。本次重构将光学模型重构为可堆叠的层结构，每层独立计算反射矩阵，组合时按顺序传递光强。

## 🏗️ 新架构设计

### 核心类结构

```
┌─────────────────────────────────────────────────────────┐
│                    LayerStack                           │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐│
│  │ OpticalLayer │  │ OpticalLayer │  │ OpticalLayer ││
│  │  (层1矩阵)  │  │  (层2矩阵)  │  │  (层N矩阵)  ││
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘│
│         │                    │                    │        │
│         ▼                    ▼                    ▼        │
│  ┌───────────────────────────────────────────────────┐  │
│  │              矩阵链式相乘 (总传输矩阵)              │  │
│  └───────────────────────────────────────────────────┘  │
│                          │                               │
│                          ▼                               │
│  ┌───────────────────────────────────────────────────┐  │
│  │              反射率/透射率计算                   │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## 📦 核心组件

### 1. Complex 类 - 复数运算基础

```javascript
class Complex {
    constructor(real = 0, imag = 0);
    add(c);           // 复数加法
    sub(c);           // 复数减法
    mul(c);           // 复数乘法
    div(c);           // 复数除法
    abs();            // 模长
    conjugate();      // 共轭
    exp();            // 指数
    static one();      // 单位复数 1
    static zero();     // 零复数
}
```

### 2. Matrix2x2 类 - 2x2复数矩阵

```javascript
class Matrix2x2 {
    constructor(m00, m01, m10, m11);
    mul(m);                // 矩阵乘法
    determinant();         // 行列式
    static identity();   // 单位矩阵
}
```

### 3. OpticalLayer 类 - 独立光学层

```javascript
class OpticalLayer {
    constructor(refractiveIndex, thickness, name = null);
    getPhaseThickness(angleDeg, lambda);  // 相位厚度
    getTransferMatrix(angleDeg, lambda);   // 传输矩阵
}
```

### 4. Interface 类 - 界面菲涅尔系数

```javascript
class Interface {
    static fresnelCoefficients(n1, n2, angleRad, polarization = 'average');
    static getMatrix(n1, n2, angleRad, polarization);
}
```

### 5. LayerStack 类 - 层堆叠核心

```javascript
class LayerStack {
    constructor(n0 = 1.0, nSubstrate = 1.5);
    
    // 核心API - 链式调用
    addLayer(refractiveIndex, thickness, name = null);
    addRepeatingUnit(unitLayers, repeatCount);
    setPolarization(polarization);
    clear();
    
    // 计算方法
    calculateOverallMatrix(angleDeg, lambda);
    calculateReflectance(angleDeg, lambda);
    calculateTransmittance(angleDeg, lambda);
    calculateSpectrum(angleDeg);
    toRgbSpectrum(angleDeg);
    
    // 工厂方法 - 快速创建标准结构
    static createThinFilm(thickness, refractiveIndex);
    static createButterflyWing(layerSpacing, refractiveIndex, layersCount);
    static createDichroicFilter(layerList);
    
    // 工具函数
    static Util = { wavelengthToRGB, rgbToHex };
}
```

## ✨ 架构特性

### 1. 完全解耦的层设计
- 每层独立配置折射率和厚度
- 每层独立计算传输矩阵
- 层之间通过矩阵乘法组合
- 支持任意数量的层堆叠

### 2. 灵活的组合方式
- 链式API调用，代码简洁直观
- 支持重复单元堆叠（布拉格反射镜）
- 工厂方法快速创建常用结构
- 支持自定义偏振模式（s/p/average）

### 3. 物理正确性
- 完整的传输矩阵法实现
- 菲涅尔系数精确计算
- 支持斜入射和偏振
- 能量守恒：R + T ≈ 1（无吸收）

### 4. 向后兼容性
- 保留原有 StructuralColorModel API
- 所有旧代码无需修改
- 平滑过渡到新架构

## 💡 使用示例

### 示例1：创建单层薄膜

```javascript
// 旧方式
const model = new StructuralColorModel();
const reflectance = model.thinFilmInterference(200, 1.5, 0, 500);

// 新方式
const stack = LayerStack.createThinFilm(200, 1.5);
const reflectance = stack.calculateReflectance(0, 500);
```

### 示例2：创建蝴蝶翅膀多层结构

```javascript
// 旧方式
const model = new StructuralColorModel();
const spectrum = model.calculateSpectrum(200, 1.5, 6, 45);

// 新方式
const wing = LayerStack.createButterflyWing(200, 1.5, 6);
const spectrum = wing.calculateSpectrum(45);
const color = wing.toRgbSpectrum(45);
```

### 示例3：自定义复杂堆叠

```javascript
// 创建布拉格反射镜（高反射率多层膜）
const braggMirror = new LayerStack(1.0, 1.5)
    .setPolarization('s');

// 添加10个周期的高低折射率交替层
const unit = [
    new OpticalLayer(2.0, 100, 'TiO2'),
    new OpticalLayer(1.45, 138, 'SiO2')
];
braggMirror.addRepeatingUnit(unit, 10);

// 计算45度入射角的光谱
const spectrum = braggMirror.calculateSpectrum(45);
const color = braggMirror.toRgbSpectrum(45);
```

### 示例4：二向色滤光片

```javascript
const dichroic = LayerStack.createDichroicFilter([
    { n: 2.0, thickness: 50, name: 'Layer1' },
    { n: 1.45, thickness: 70, name: 'Layer2' },
    { n: 2.0, thickness: 50, name: 'Layer3' },
    { n: 1.45, thickness: 70, name: 'Layer4' },
]);

const blueReflection = dichroic.toRgbSpectrum(0);
```

## 🔬 物理原理

### 传输矩阵法

对于多层膜结构，总传输矩阵为各层矩阵的乘积：

```
M_total = M_N × M_{N-1} × ... × M_2 × M_1
```

每层的传输矩阵为：

```
     ┌                  ┐
     │ e^{iδ}      0   │
M = │                  │
     │ 0        e^{-iδ}│
     └                  ┘
```

其中 δ = (2π/λ) × n × d × cosθ 为相位厚度。

### 界面矩阵

界面处的菲涅尔反射和透射系数构成界面矩阵，用于连接各层之间的光场。

### 反射率计算

从总矩阵计算反射率：

```
r = M.m10 / M.m00
R = |r|²
```

## 📊 测试覆盖

本次重构包含完整的测试套件：

| 测试类别 | 测试数量 | 覆盖内容 |
|---------|---------|---------|
| 复数运算 | 4 | 加减乘除、模、共轭 |
| 矩阵运算 | 2 | 乘法、单位矩阵、行列式 |
| 光学层 | 2 | 相位厚度、传输矩阵 |
| 菲涅尔系数 | 2 | 正入射、斜入射、偏振 |
| 层堆叠 | 4 | 创建、链式调用、清空 |
| 反射率计算 | 4 | 范围、能量守恒、稳定性 |
| 光谱计算 | 2 | 数据有效性、颜色转换 |
| 向后兼容 | 3 | 旧API保持工作 |
| 高级功能 | 2 | 重复单元、工厂方法 |
| 工具函数 | 2 | 波长转RGB、十六进制转换 |
| **总计** | **27** | 完整覆盖所有功能 |

## 🎯 架构优势

### 对比旧架构

| 特性 | 旧架构 | 新架构 |
|------|--------|--------|
| 单层/多层分离 | ✅ 分离函数 | ❌ 统一架构 |
| 自定义层结构 | ❌ 困难 | ✅ 灵活配置 |
| 偏振支持 | ❌ 固定平均 | ✅ s/p/平均 |
| 工厂模式 | ❌ 无 | ✅ 完整支持 |
| 链式API | ❌ 无 | ✅ 流畅调用 |
| 矩阵复用 | ❌ 重复计算 | ✅ 一次计算多次使用 |
| 扩展性 | ❌ 差 | ✅ 优秀 |

### 主要改进

1. **代码复用**：统一的矩阵计算，避免重复逻辑
2. **灵活性**：支持任意层结构组合
3. **可维护性**：清晰的类职责分离
4. **可测试性**：每个组件可独立测试
5. **用户体验**：链式API更直观

## 🚀 未来扩展方向

基于新架构，可以轻松实现以下功能：

1. **吸收层支持**：添加复折射率支持
2. **渐变折射率层**：支持梯度折射率材料
3. **各向异性材料**：双折射晶体支持
4. **非相干叠加**：厚层的非相干处理
5. **角度色散**：完整的BRDF计算
6. **优化器**：自动优化层结构实现目标光谱

## 📝 总结

本次架构重构成功实现了：

✅ **将光学模型从分离函数重构为面向对象的层堆叠架构

✅ **每层独立计算传输矩阵，通过矩阵乘法组合**

✅ **支持任意层结构的灵活组合**

✅ **提供工厂方法快速创建标准结构**

✅ **链式API设计，代码简洁直观**

✅ **完全向后兼容，所有现有测试通过**

✅ **27个测试用例全部通过，覆盖所有功能**

新架构为蝴蝶翅膀结构色模拟提供了强大而灵活的光学计算基础，为未来的功能扩展奠定了坚实基础。
