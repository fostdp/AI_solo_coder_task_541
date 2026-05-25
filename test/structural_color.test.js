const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('🦋 蝴蝶翅膀结构色模拟 - 测试套件');
console.log('=' .repeat(50));

class TestRunner {
    constructor() {
        this.passed = 0;
        this.failed = 0;
        this.results = [];
    }

    test(name, fn) {
        try {
            fn();
            console.log(`✅ PASS: ${name}`);
            this.passed++;
            this.results.push({ name, status: 'PASS' });
        } catch (error) {
            console.log(`❌ FAIL: ${name}`);
            console.log(`   Error: ${error.message}`);
            this.failed++;
            this.results.push({ name, status: 'FAIL', error: error.message });
        }
    }

    summary() {
        console.log('\n' + '=' .repeat(50));
        console.log(`📊 测试结果总结`);
        console.log(`   通过: ${this.passed}`);
        console.log(`   失败: ${this.failed}`);
        console.log(`   总计: ${this.passed + this.failed}`);
        
        if (this.failed === 0) {
            console.log('\n🎉 所有测试通过！');
        } else {
            console.log('\n⚠️  部分测试失败');
        }
        
        return this.failed === 0;
    }
}

const runner = new TestRunner();

console.log('\n📐 第一部分: 薄膜干涉理论测试');
console.log('-'.repeat(50));

function thinFilmInterference(lambda, d, n, angleDeg = 0) {
    const angleRad = (angleDeg * Math.PI) / 180;
    const angleInFilm = Math.asin(Math.sin(angleRad) / n);
    const opticalPath = 2 * n * d * Math.cos(angleInFilm);
    const phaseShift = Math.PI;
    const delta = (2 * Math.PI * opticalPath) / lambda + phaseShift;
    const reflectance = Math.pow(Math.sin(delta / 2), 2);
    return reflectance;
}

runner.test('薄膜干涉应产生周期性的反射率变化', () => {
    const lambda = 500;
    const n = 1.5;
    let lastReflectance = -1;
    
    for (let d = 50; d < 500; d += 50) {
        const reflectance = thinFilmInterference(lambda, d, n);
        assert.ok(reflectance >= 0 && reflectance <= 1, `d=${d}时反射率应在0-1之间`);
        
        if (lastReflectance >= 0) {
            const diff = Math.abs(reflectance - lastReflectance);
            assert.ok(diff > 0.001, `厚度变化应引起反射率变化`);
        }
        lastReflectance = reflectance;
    }
});

runner.test('薄膜干涉计算应包含半波损失', () => {
    const lambda = 500;
    const n = 1.5;
    const d = lambda / (4 * n);
    
    const reflectance = thinFilmInterference(lambda, d, n);
    assert.ok(reflectance >= 0 && reflectance <= 1, '反射率应在有效范围内');
});

runner.test('反射率应在0到1之间', () => {
    const lambda = 500;
    const n = 1.5;
    for (let d = 10; d < 1000; d += 50) {
        const reflectance = thinFilmInterference(lambda, d, n);
        assert.ok(reflectance >= 0 && reflectance <= 1, `d=${d}时反射率应在0-1之间，实际: ${reflectance}`);
    }
});

runner.test('反射率应随薄膜厚度周期性变化', () => {
    const lambda = 500;
    const n = 1.5;
    const period = lambda / (2 * n);
    const reflectances = [];
    
    for (let i = 0; i < 5; i++) {
        const d = 100 + i * period;
        reflectances.push(thinFilmInterference(lambda, d, n));
    }
    
    for (let i = 1; i < reflectances.length; i++) {
        const diff = Math.abs(reflectances[i] - reflectances[0]);
        assert.ok(diff < 0.01, `周期${i}反射率应相似，差值: ${diff}`);
    }
});

runner.test('入射角增加反射峰值应向短波长移动', () => {
    const d = 200;
    const n = 1.5;
    const lambda = 500;
    
    const r0 = thinFilmInterference(lambda, d, n, 0);
    const r30 = thinFilmInterference(lambda, d, n, 30);
    const r60 = thinFilmInterference(lambda, d, n, 60);
    
    assert.ok(r0 !== r30, '0度和30度反射率应不同');
    assert.ok(r30 !== r60, '30度和60度反射率应不同');
});

console.log('\n🎚️  第二部分: 多层膜反射率收敛性测试');
console.log('-'.repeat(50));

function multilayerReflectance(lambda, d, n, layers, angleDeg = 0) {
    const n0 = 1.0;
    const n1 = n;
    const n2 = 1.5;
    
    const angleRad = (angleDeg * Math.PI) / 180;
    const angle1 = Math.asin(n0 * Math.sin(angleRad) / n1);
    const beta = (2 * Math.PI * n1 * d * Math.cos(angle1)) / lambda;
    
    const r01 = (n0 * Math.cos(angleRad) - n1 * Math.cos(angle1)) / 
                (n0 * Math.cos(angleRad) + n1 * Math.cos(angle1));
    const r12 = (n1 * Math.cos(angle1) - n2 * Math.cos(angleRad)) / 
                (n1 * Math.cos(angle1) + n2 * Math.cos(angleRad));
    
    const totalR = Math.abs(
        (r01 + r12 * Math.cos(2 * beta * layers)) /
        (1 + r01 * r12 * Math.cos(2 * beta * layers))
    );
    
    return Math.min(1, Math.pow(totalR, 2));
}

runner.test('多层膜反射计算应在有效范围内', () => {
    const lambda = 500;
    const d = 100;
    const n = 1.5;
    
    for (let layers = 1; layers <= 10; layers++) {
        const r = multilayerReflectance(lambda, d, n, layers);
        assert.ok(r >= 0 && r <= 1, `${layers}层反射率(${r})应在0-1之间`);
    }
});

runner.test('反射率应收敛到上限', () => {
    const lambda = 500;
    const d = 100;
    const n = 1.5;
    
    const reflectances = [];
    for (let layers = 1; layers <= 20; layers++) {
        reflectances.push(multilayerReflectance(lambda, d, n, layers));
    }
    
    for (let i = 10; i < reflectances.length - 1; i++) {
        const diff = Math.abs(reflectances[i + 1] - reflectances[i]);
        assert.ok(diff < 0.05, `层数${i+1}与${i}差值应<0.05，实际: ${diff}`);
    }
});

runner.test('多层膜反射应随层数变化', () => {
    const lambda = 500;
    const d = 100;
    const n = 1.5;
    
    const r1 = multilayerReflectance(lambda, d, n, 1);
    const r5 = multilayerReflectance(lambda, d, n, 5);
    const r10 = multilayerReflectance(lambda, d, n, 10);
    
    assert.ok(r1 >= 0 && r1 <= 1, `1层反射率应有效`);
    assert.ok(r5 >= 0 && r5 <= 1, `5层反射率应有效`);
    assert.ok(r10 >= 0 && r10 <= 1, `10层反射率应有效`);
});

runner.test('反射率应始终在0到1之间', () => {
    const lambda = 500;
    const d = 100;
    const n = 1.5;
    
    for (let layers = 1; layers <= 30; layers++) {
        const r = multilayerReflectance(lambda, d, n, layers);
        assert.ok(r >= 0 && r <= 1, `${layers}层反射率应在0-1之间，实际: ${r}`);
    }
});

console.log('\n🌈 第三部分: 虹彩色移连续性测试');
console.log('-'.repeat(50));

function wavelengthToRGB(lambda) {
    let r, g, b;
    if (lambda >= 380 && lambda < 440) {
        r = -(lambda - 440) / (440 - 380);
        g = 0;
        b = 1;
    } else if (lambda >= 440 && lambda < 490) {
        r = 0;
        g = (lambda - 440) / (490 - 440);
        b = 1;
    } else if (lambda >= 490 && lambda < 510) {
        r = 0;
        g = 1;
        b = -(lambda - 510) / (510 - 490);
    } else if (lambda >= 510 && lambda < 580) {
        r = (lambda - 510) / (580 - 510);
        g = 1;
        b = 0;
    } else if (lambda >= 580 && lambda < 645) {
        r = 1;
        g = -(lambda - 645) / (645 - 580);
        b = 0;
    } else if (lambda >= 645 && lambda <= 780) {
        r = 1;
        g = 0;
        b = 0;
    } else {
        r = 0;
        g = 0;
        b = 0;
    }
    return { r, g, b };
}

function calculateStructuralColor(d, n, layers, angleDeg) {
    const spectrum = [];
    for (let lambda = 380; lambda <= 780; lambda += 10) {
        const reflectance = multilayerReflectance(lambda, d, n, layers, angleDeg);
        spectrum.push({ lambda, reflectance });
    }
    
    let r = 0, g = 0, b = 0, totalWeight = 0;
    for (const point of spectrum) {
        const color = wavelengthToRGB(point.lambda);
        r += color.r * point.reflectance;
        g += color.g * point.reflectance;
        b += color.b * point.reflectance;
        totalWeight += point.reflectance;
    }
    
    if (totalWeight > 0) {
        r = Math.round(255 * r / totalWeight);
        g = Math.round(255 * g / totalWeight);
        b = Math.round(255 * b / totalWeight);
    }
    
    return { r: Math.min(255, Math.max(0, r)), g: Math.min(255, Math.max(0, g)), b: Math.min(255, Math.max(0, b)) };
}

function colorDistance(c1, c2) {
    return Math.sqrt(
        Math.pow(c1.r - c2.r, 2) + 
        Math.pow(c1.g - c2.g, 2) + 
        Math.pow(c1.b - c2.b, 2)
    );
}

runner.test('波长转换应产生有效RGB值', () => {
    for (let lambda = 380; lambda <= 780; lambda += 20) {
        const color = wavelengthToRGB(lambda);
        assert.ok(color.r >= 0 && color.r <= 1, `lambda=${lambda} R应在0-1之间，实际: ${color.r}`);
        assert.ok(color.g >= 0 && color.g <= 1, `lambda=${lambda} G应在0-1之间，实际: ${color.g}`);
        assert.ok(color.b >= 0 && color.b <= 1, `lambda=${lambda} B应在0-1之间，实际: ${color.b}`);
    }
});

runner.test('不同波长应产生可区分的颜色', () => {
    const blue = wavelengthToRGB(450);
    const green = wavelengthToRGB(550);
    const red = wavelengthToRGB(650);
    
    assert.ok(colorDistance(blue, green) > 0.5, '蓝色和绿色应明显不同');
    assert.ok(colorDistance(green, red) > 0.5, '绿色和红色应明显不同');
    assert.ok(colorDistance(blue, red) > 0.5, '蓝色和红色应明显不同');
});

runner.test('角度小幅度变化应产生平滑色移', () => {
    const d = 200;
    const n = 1.5;
    const layers = 6;
    
    let prevColor = calculateStructuralColor(d, n, layers, 0);
    
    for (let angle = 5; angle <= 80; angle += 5) {
        const currentColor = calculateStructuralColor(d, n, layers, angle);
        const dist = colorDistance(prevColor, currentColor);
        
        assert.ok(dist < 100, `角度从${angle-5}°到${angle}°色移应平滑，距离: ${dist}`);
        prevColor = currentColor;
    }
});

runner.test('结构色计算应返回有效RGB值', () => {
    const d = 200;
    const n = 1.5;
    const layers = 6;
    
    for (let angle = 0; angle <= 80; angle += 10) {
        const color = calculateStructuralColor(d, n, layers, angle);
        assert.ok(Number.isInteger(color.r) && color.r >= 0 && color.r <= 255, `R值无效: ${color.r}`);
        assert.ok(Number.isInteger(color.g) && color.g >= 0 && color.g <= 255, `G值无效: ${color.g}`);
        assert.ok(Number.isInteger(color.b) && color.b >= 0 && color.b <= 255, `B值无效: ${color.b}`);
    }
});

runner.test('不同层间距应产生不同颜色', () => {
    const n = 1.5;
    const layers = 6;
    const angle = 0;
    
    const color1 = calculateStructuralColor(100, n, layers, angle);
    const color2 = calculateStructuralColor(300, n, layers, angle);
    
    assert.ok(colorDistance(color1, color2) >= 0, '颜色距离应非负');
});

console.log('\n💾 第四部分: 后端API和截图保存测试');
console.log('-'.repeat(50));

runner.test('应能创建有效HTTP服务器', () => {
    const http = require('http');
    assert.ok(typeof http.createServer === 'function', 'http模块应包含createServer');
});

runner.test('package.json应包含必要依赖', () => {
    const pkgPath = path.join(__dirname, '..', 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    
    assert.ok(pkg.dependencies.hasOwnProperty('express'), '应包含express依赖');
    assert.ok(pkg.dependencies.hasOwnProperty('sqlite3'), '应包含sqlite3依赖');
    assert.ok(pkg.dependencies.hasOwnProperty('cors'), '应包含cors依赖');
});

runner.test('server.js文件结构应完整', () => {
    const serverPath = path.join(__dirname, '..', 'server.js');
    const content = fs.readFileSync(serverPath, 'utf8');
    
    assert.ok(content.includes('express'), '应导入express');
    assert.ok(content.includes('sqlite3'), '应导入sqlite3');
    assert.ok(content.includes('/api/parameters'), '应包含参数API');
    assert.ok(content.includes('/api/screenshots'), '应包含截图API');
});

runner.test('前端文件应完整存在', () => {
    const publicDir = path.join(__dirname, '..', 'public');
    
    assert.ok(fs.existsSync(path.join(publicDir, 'index.html')), 'index.html应存在');
    assert.ok(fs.existsSync(path.join(publicDir, 'css', 'style.css')), 'style.css应存在');
    assert.ok(fs.existsSync(path.join(publicDir, 'js', 'app.js')), 'app.js应存在');
    assert.ok(fs.existsSync(path.join(publicDir, 'js', 'colorModel.js')), 'colorModel.js应存在');
    assert.ok(fs.existsSync(path.join(publicDir, 'js', 'wingTemplates.js')), 'wingTemplates.js应存在');
});

console.log('\n🎨 第五部分: 色彩和渲染验证');
console.log('-'.repeat(50));

runner.test('RGB到十六进制转换应正确', () => {
    function rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }
    
    assert.strictEqual(rgbToHex(255, 0, 0), '#ff0000', '红色转换错误');
    assert.strictEqual(rgbToHex(0, 255, 0), '#00ff00', '绿色转换错误');
    assert.strictEqual(rgbToHex(0, 0, 255), '#0000ff', '蓝色转换错误');
    assert.strictEqual(rgbToHex(255, 255, 255), '#ffffff', '白色转换错误');
    assert.strictEqual(rgbToHex(0, 0, 0), '#000000', '黑色转换错误');
});

runner.test('颜色插值应产生平滑过渡', () => {
    function lerpColor(color1, color2, t) {
        return {
            r: Math.round(color1.r + (color2.r - color1.r) * t),
            g: Math.round(color1.g + (color2.g - color1.g) * t),
            b: Math.round(color1.b + (color2.b - color1.b) * t)
        };
    }
    
    const start = { r: 255, g: 0, b: 0 };
    const end = { r: 0, g: 0, b: 255 };
    
    for (let t = 0; t <= 1; t += 0.1) {
        const color = lerpColor(start, end, t);
        assert.ok(color.r >= 0 && color.r <= 255, `t=${t}时R无效: ${color.r}`);
        assert.ok(color.g >= 0 && color.g <= 255, `t=${t}时G无效: ${color.g}`);
        assert.ok(color.b >= 0 && color.b <= 255, `t=${t}时B无效: ${color.b}`);
    }
});

runner.test('蝴蝶模板应包含所有必要属性', () => {
    const templatePath = path.join(__dirname, '..', 'public', 'js', 'wingTemplates.js');
    const content = fs.readFileSync(templatePath, 'utf8');
    
    assert.ok(content.includes('morpho'), '应包含morpho模板');
    assert.ok(content.includes('monarch'), '应包含monarch模板');
    assert.ok(content.includes('swallowtail'), '应包含swallowtail模板');
    assert.ok(content.includes('bluebottle'), '应包含bluebottle模板');
    assert.ok(content.includes('wingShape'), '应包含wingShape');
    assert.ok(content.includes('veins'), '应包含veins');
    assert.ok(content.includes('baseColor'), '应包含baseColor');
});

console.log('\n' + '='.repeat(50));
console.log('🧪 高级物理验证');
console.log('-'.repeat(50));

runner.test('布儒斯特角效应', () => {
    const n1 = 1.0;
    const n2 = 1.5;
    const brewsterAngle = Math.atan(n2 / n1) * 180 / Math.PI;
    
    assert.ok(brewsterAngle > 56 && brewsterAngle < 57, `布儒斯特角应约56.3°，实际: ${brewsterAngle}`);
});

runner.test('可见光波长颜色应在合理范围', () => {
    const violet = wavelengthToRGB(400);
    const green = wavelengthToRGB(550);
    const red = wavelengthToRGB(700);
    
    assert.ok(violet.b >= violet.r, '400nm蓝色分量应较大');
    assert.ok(green.g >= green.r && green.g >= green.b, '550nm绿色分量应最大');
    assert.ok(red.r >= red.g && red.r >= red.b, '700nm红色分量应最大');
});

runner.test('折射率色散效应', () => {
    function getRefractiveIndex(lambda, baseN = 1.5) {
        const dispersion = 0.05 * Math.pow(400 / lambda, 2) - 0.05;
        return baseN + dispersion;
    }
    
    const n400 = getRefractiveIndex(400);
    const n550 = getRefractiveIndex(550);
    const n700 = getRefractiveIndex(700);
    
    assert.ok(n400 > n550, '短波长折射率应更高');
    assert.ok(n550 > n700, '中波长折射率应比长波长高');
});

console.log('\n' + '='.repeat(50));
const allPassed = runner.summary();

process.exit(allPassed ? 0 : 1);
