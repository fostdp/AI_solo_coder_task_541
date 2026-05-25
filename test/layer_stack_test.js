const { Complex, Matrix2x2, OpticalLayer, Interface, LayerStack, StructuralColorModel } = require('../public/js/colorModel.js');

console.log('🦋 层堆叠光学架构测试');
console.log('='.repeat(60));

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`✅ PASS: ${name}`);
        passed++;
    } catch (error) {
        console.log(`❌ FAIL: ${name}`);
        console.log(`   错误: ${error.message}`);
        failed++;
    }
}

function approxEqual(a, b, tolerance = 1e-6) {
    return Math.abs(a - b) < tolerance;
}

console.log('\n📐 第一部分: 复数运算验证');
console.log('-'.repeat(60));

test('复数加法', () => {
    const a = new Complex(2, 3);
    const b = new Complex(4, 5);
    const result = a.add(b);
    if (!approxEqual(result.real, 6) || !approxEqual(result.imag, 8)) {
        throw new Error(`期望 (6, 8), 实际 (${result.real}, ${result.imag})`);
    }
});

test('复数乘法', () => {
    const a = new Complex(1, 2);
    const b = new Complex(3, 4);
    const result = a.mul(b);
    if (!approxEqual(result.real, -5) || !approxEqual(result.imag, 10)) {
        throw new Error(`期望 (-5, 10), 实际 (${result.real}, ${result.imag})`);
    }
});

test('复数模计算', () => {
    const a = new Complex(3, 4);
    const result = a.abs();
    if (!approxEqual(result, 5)) {
        throw new Error(`期望 5, 实际 ${result}`);
    }
});

test('复数共轭', () => {
    const a = new Complex(3, 4);
    const result = a.conjugate();
    if (!approxEqual(result.real, 3) || !approxEqual(result.imag, -4)) {
        throw new Error(`期望 (3, -4), 实际 (${result.real}, ${result.imag})`);
    }
});

console.log('\n🔢 第二部分: 矩阵运算验证');
console.log('-'.repeat(60));

test('单位矩阵', () => {
    const identity = Matrix2x2.identity();
    if (!approxEqual(identity.m00.real, 1) || !approxEqual(identity.m11.real, 1)) {
        throw new Error('单位矩阵对角线应为1');
    }
    if (!approxEqual(identity.m01.real, 0) || !approxEqual(identity.m10.real, 0)) {
        throw new Error('单位矩阵非对角线应为0');
    }
});

test('矩阵乘法', () => {
    const m1 = new Matrix2x2(
        new Complex(1), new Complex(2),
        new Complex(3), new Complex(4)
    );
    const m2 = Matrix2x2.identity();
    const result = m1.mul(m2);
    
    if (!approxEqual(result.m00.real, 1) || !approxEqual(result.m11.real, 4)) {
        throw new Error('单位矩阵乘法结果应为原矩阵');
    }
});

console.log('\n🎯 第三部分: 光学层计算验证');
console.log('-'.repeat(60));

test('光学层相位厚度计算', () => {
    const layer = new OpticalLayer(1.5, 200);
    const phase = layer.getPhaseThickness(0, 500);
    const expected = (2 * Math.PI * 1.5 * 200) / 500;
    if (!approxEqual(phase, expected)) {
        throw new Error(`期望 ${expected}, 实际 ${phase}`);
    }
});

test('光学层传输矩阵行列式应为1', () => {
    const layer = new OpticalLayer(1.5, 200);
    const matrix = layer.getTransferMatrix(0, 500);
    const det = matrix.determinant();
    if (!approxEqual(det.abs(), 1)) {
        throw new Error(`传输矩阵行列式应为1，实际 ${det.abs()}`);
    }
});

console.log('\n🔍 第四部分: 菲涅尔系数验证');
console.log('-'.repeat(60));

test('正入射菲涅尔反射', () => {
    const { r } = Interface.fresnelCoefficients(1.0, 1.5, 0);
    const expected = (1.0 - 1.5) / (1.0 + 1.5);
    if (!approxEqual(r, expected)) {
        throw new Error(`正入射反射率应为 ${expected}, 实际 ${r}`);
    }
});

test('s偏振和p偏振菲涅尔系数', () => {
    const s = Interface.fresnelCoefficients(1.0, 1.5, Math.PI / 4, 's');
    const p = Interface.fresnelCoefficients(1.0, 1.5, Math.PI / 4, 'p');
    if (s.r === p.r) {
        throw new Error('45度入射角下s和p偏振反射率应不同');
    }
});

console.log('\n📚 第五部分: 层堆叠组合验证');
console.log('-'.repeat(60));

test('单层薄膜创建', () => {
    const stack = LayerStack.createThinFilm(200, 1.5);
    if (stack.layers.length !== 1) {
        throw new Error(`应为1层，实际 ${stack.layers.length}`);
    }
});

test('蝴蝶翅膀多层结构创建', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    if (stack.layers.length !== 11) {
        throw new Error(`应为11层，实际 ${stack.layers.length}`);
    }
});

test('链式API调用', () => {
    const stack = new LayerStack()
        .addLayer(1.5, 100, 'layer1')
        .addLayer(1.0, 100, 'air')
        .addLayer(1.5, 100, 'layer2')
        .setPolarization('s');
    
    if (stack.layers.length !== 3) {
        throw new Error(`应为3层，实际 ${stack.layers.length}`);
    }
});

test('清空层堆叠', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    stack.clear();
    if (stack.layers.length !== 0) {
        throw new Error(`清空后应为0层，实际 ${stack.layers.length}`);
    }
});

console.log('\n✨ 第六部分: 反射率计算验证');
console.log('-'.repeat(60));

test('单层薄膜反射率在0-1之间', () => {
    const stack = LayerStack.createThinFilm(200, 1.5);
    const reflectance = stack.calculateReflectance(0, 500);
    if (reflectance < 0 || reflectance > 1) {
        throw new Error(`反射率应在0-1之间，实际 ${reflectance}`);
    }
});

test('多层膜反射率在0-1之间', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    const reflectance = stack.calculateReflectance(0, 500);
    if (reflectance < 0 || reflectance > 1) {
        throw new Error(`反射率应在0-1之间，实际 ${reflectance}`);
    }
});

test('掠射角度反射率计算稳定', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    for (let angle = 0; angle <= 85; angle += 5) {
        const reflectance = stack.calculateReflectance(angle, 500);
        if (isNaN(reflectance) || reflectance < 0 || reflectance > 1) {
            throw new Error(`角度 ${angle}° 反射率无效: ${reflectance}`);
        }
    }
});

test('反射率 + 透射率 ≈ 1 (无吸收)', () => {
    const stack = LayerStack.createThinFilm(200, 1.5);
    const r = stack.calculateReflectance(0, 500);
    const t = stack.calculateTransmittance(0, 500);
    if (!approxEqual(r + t, 1, 0.1)) {
        throw new Error(`反射率+透射率应≈1，实际 R=${r}, T=${t}, R+T=${r + t}`);
    }
});

console.log('\n🌈 第七部分: 光谱计算验证');
console.log('-'.repeat(60));

test('光谱计算返回有效数据', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    const spectrum = stack.calculateSpectrum(0);
    
    if (!Array.isArray(spectrum)) {
        throw new Error('光谱应返回数组');
    }
    if (spectrum.length === 0) {
        throw new Error('光谱数组不应为空');
    }
    
    spectrum.forEach((point, i) => {
        if (!point.lambda || point.reflectance === undefined) {
            throw new Error(`光谱点 ${i} 数据不完整`);
        }
        if (point.reflectance < 0 || point.reflectance > 1) {
            throw new Error(`光谱点 ${i} 反射率超出范围: ${point.reflectance}`);
        }
    });
});

test('光谱转RGB返回有效颜色', () => {
    const stack = LayerStack.createButterflyWing(200, 1.5, 6);
    const color = stack.toRgbSpectrum(0);
    
    if (color.r < 0 || color.r > 255) {
        throw new Error(`R值超出范围: ${color.r}`);
    }
    if (color.g < 0 || color.g > 255) {
        throw new Error(`G值超出范围: ${color.g}`);
    }
    if (color.b < 0 || color.b > 255) {
        throw new Error(`B值超出范围: ${color.b}`);
    }
});

console.log('\n🔗 第八部分: 向后兼容性验证');
console.log('-'.repeat(60));

test('StructuralColorModel API保持兼容', () => {
    const model = new StructuralColorModel();
    
    const spectrum = model.calculateSpectrum(200, 1.5, 6, 0);
    const color = model.spectrumToRGB(spectrum);
    
    if (!Array.isArray(spectrum) || spectrum.length === 0) {
        throw new Error('calculateSpectrum 不兼容');
    }
    if (!color || color.r === undefined) {
        throw new Error('spectrumToRGB 不兼容');
    }
});

test('thinFilmInterference 兼容性', () => {
    const model = new StructuralColorModel();
    const reflectance = model.thinFilmInterference(200, 1.5, 0, 500);
    
    if (reflectance < 0 || reflectance > 1) {
        throw new Error(`thinFilmInterference 返回值无效: ${reflectance}`);
    }
});

test('multilayerReflectance 兼容性', () => {
    const model = new StructuralColorModel();
    const reflectance = model.multilayerReflectance(200, 1.5, 6, 0, 500);
    
    if (reflectance < 0 || reflectance > 1) {
        throw new Error(`multilayerReflectance 返回值无效: ${reflectance}`);
    }
});

console.log('\n🔄 第九部分: 高级堆叠模式验证');
console.log('-'.repeat(60));

test('重复单元堆叠', () => {
    const unit = [
        new OpticalLayer(1.5, 100, 'high'),
        new OpticalLayer(1.0, 100, 'low')
    ];
    
    const stack = new LayerStack();
    stack.addRepeatingUnit(unit, 3);
    
    if (stack.layers.length !== 6) {
        throw new Error(`应为6层，实际 ${stack.layers.length}`);
    }
});

test('二向色滤光片创建', () => {
    const layers = [
        { n: 1.5, thickness: 100, name: 'layer1' },
        { n: 1.0, thickness: 100, name: 'layer2' },
        { n: 1.5, thickness: 100, name: 'layer3' }
    ];
    
    const stack = LayerStack.createDichroicFilter(layers);
    if (stack.layers.length !== 3) {
        throw new Error(`应为3层，实际 ${stack.layers.length}`);
    }
});

console.log('\n🧪 第十部分: 工具函数验证');
console.log('-'.repeat(60));

test('波长转RGB函数', () => {
    const { wavelengthToRGB } = LayerStack.Util;
    
    const red = wavelengthToRGB(650);
    const green = wavelengthToRGB(550);
    const blue = wavelengthToRGB(450);
    
    if (red.r <= red.g || red.r <= red.b) {
        throw new Error('红光R分量应最大');
    }
    if (green.g <= green.r || green.g <= green.b) {
        throw new Error('绿光G分量应最大');
    }
    if (blue.b <= blue.r || blue.b <= blue.g) {
        throw new Error('蓝光B分量应最大');
    }
});

test('RGB转十六进制', () => {
    const { rgbToHex } = LayerStack.Util;
    const hex = rgbToHex(255, 0, 0);
    if (hex !== '#ff0000') {
        throw new Error(`期望 #ff0000, 实际 ${hex}`);
    }
});

console.log('\n' + '='.repeat(60));
console.log(`📋 测试总结`);
console.log(`   通过: ${passed}`);
console.log(`   失败: ${failed}`);
console.log(`   总计: ${passed + failed}`);

if (failed === 0) {
    console.log('\n🎉 层堆叠光学架构所有测试通过！');
    console.log('');
    console.log('🏗️  架构特性:');
    console.log('   ✅ 复数运算支持复数矩阵');
    console.log('   ✅ 2x2传输矩阵计算');
    console.log('   ✅ 可独立配置每层折射率和厚度');
    console.log('   ✅ 界面矩阵自动计算');
    console.log('   ✅ 矩阵链式相乘计算总传输');
    console.log('   ✅ s/p偏振支持');
    console.log('   ✅ 反射率/透射率计算');
    console.log('   ✅ 光谱计算和颜色转换');
    console.log('   ✅ 工厂函数快速创建标准结构');
    console.log('   ✅ 完全向后兼容旧API');
    console.log('');
    console.log('💡 使用示例:');
    console.log('  // 创建单层薄膜');
    console.log('  const stack = LayerStack.createThinFilm(200, 1.5);');
    console.log('');
    console.log('  // 创建蝴蝶翅膀多层结构');
    console.log('  const wing = LayerStack.createButterflyWing(200, 1.5, 6);');
    console.log('');
    console.log('  // 自定义堆叠');
    console.log('  const custom = new LayerStack()');
    console.log('    .addLayer(1.8, 80, "TiO2")');
    console.log('    .addLayer(1.45, 100, "SiO2")');
    console.log('    .addLayer(1.8, 80, "TiO2")');
    console.log('    .setPolarization("p");');
    console.log('');
    console.log('  // 计算颜色');
    console.log('  const color = custom.toRgbSpectrum(45); // 45度观察');
} else {
    console.log('\n⚠️  部分测试失败，请检查代码');
    process.exit(1);
}
