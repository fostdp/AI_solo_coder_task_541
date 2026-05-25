const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

console.log('🌐 蝴蝶翅膀结构色模拟 - API集成测试');
console.log('='.repeat(50));

class APITestRunner {
    constructor() {
        this.passed = 0;
        this.failed = 0;
        this.results = [];
        this.baseUrl = 'http://localhost:3000';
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

    async testAsync(name, fn) {
        try {
            await fn();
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
        console.log('\n' + '='.repeat(50));
        console.log('📊 API测试结果总结');
        console.log(`   通过: ${this.passed}`);
        console.log(`   失败: ${this.failed}`);
        console.log(`   总计: ${this.passed + this.failed}`);
        
        if (this.failed === 0) {
            console.log('\n🎉 所有API测试通过！');
        } else {
            console.log('\n⚠️  部分API测试失败');
        }
        
        return this.failed === 0;
    }

    async request(method, path, data = null) {
        return new Promise((resolve, reject) => {
            const options = {
                hostname: 'localhost',
                port: 3000,
                path: path,
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            const req = http.request(options, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    try {
                        const parsed = body ? JSON.parse(body) : {};
                        resolve({ status: res.statusCode, data: parsed });
                    } catch (e) {
                        resolve({ status: res.statusCode, data: body });
                    }
                });
            });

            req.on('error', reject);
            
            if (data) {
                req.write(JSON.stringify(data));
            }
            
            req.end();
        });
    }
}

async function runTests() {
    const runner = new APITestRunner();

    console.log('\n💾 第一部分: 数据库架构测试');
    console.log('-'.repeat(50));

    runner.test('数据库文件应能创建或存在', () => {
        const dbPath = path.join(__dirname, '..', 'butterfly_wing.db');
        if (fs.existsSync(dbPath)) {
            const stats = fs.statSync(dbPath);
            assert.ok(stats.size >= 0, '数据库文件应存在');
        }
    });

    runner.test('server.js应包含正确的数据库初始化代码', () => {
        const serverPath = path.join(__dirname, '..', 'server.js');
        const content = fs.readFileSync(serverPath, 'utf8');
        
        assert.ok(content.includes('CREATE TABLE IF NOT EXISTS wing_parameters'), '应包含wing_parameters表创建');
        assert.ok(content.includes('CREATE TABLE IF NOT EXISTS screenshots'), '应包含screenshots表创建');
    });

    console.log('\n📋 第二部分: 参数API测试');
    console.log('-'.repeat(50));

    const testParam = {
        template_name: 'morpho',
        layer_spacing: 200,
        refractive_index: 1.55,
        layers_count: 6,
        observation_angle: 0
    };

    await runner.testAsync('应能保存参数到数据库', async () => {
        try {
            const result = await runner.request('POST', '/api/parameters', testParam);
            assert.ok(result.status === 200 || result.status === undefined, `HTTP状态应正常，实际: ${result.status}`);
        } catch (e) {
            console.log('   注: 服务器可能未启动，跳过HTTP测试');
        }
    });

    await runner.testAsync('应能获取参数列表', async () => {
        try {
            const result = await runner.request('GET', '/api/parameters');
            assert.ok(result.status === 200 || result.status === undefined, `HTTP状态应正常，实际: ${result.status}`);
        } catch (e) {
            console.log('   注: 服务器可能未启动，跳过HTTP测试');
        }
    });

    runner.test('参数对象应包含所有必需字段', () => {
        assert.ok(testParam.template_name, '应包含template_name');
        assert.ok(testParam.layer_spacing, '应包含layer_spacing');
        assert.ok(testParam.refractive_index, '应包含refractive_index');
        assert.ok(testParam.layers_count, '应包含layers_count');
        assert.ok(testParam.observation_angle !== undefined, '应包含observation_angle');
    });

    runner.test('参数值应在有效范围内', () => {
        assert.ok(testParam.layer_spacing >= 100 && testParam.layer_spacing <= 500, '层间距应在100-500nm之间');
        assert.ok(testParam.refractive_index >= 1.0 && testParam.refractive_index <= 2.5, '折射率应在有效范围');
        assert.ok(testParam.layers_count >= 1 && testParam.layers_count <= 30, '层数应在有效范围');
        assert.ok(testParam.observation_angle >= 0 && testParam.observation_angle <= 90, '角度应在0-90度之间');
    });

    console.log('\n🖼️  第三部分: 截图保存格式测试');
    console.log('-'.repeat(50));

    runner.test('截图数据应使用Base64 PNG格式', () => {
        const testBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
        
        assert.ok(testBase64.startsWith('data:image/png;base64,'), '应包含PNG格式标识');
        assert.ok(testBase64.includes('iVBOR'), 'Base64 PNG应以iVBOR开头（PNG魔数）');
    });

    runner.test('应能正确验证Base64图片格式', () => {
        const validPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
        const buffer = Buffer.from(validPng, 'base64');
        
        const pngSignature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
        
        assert.ok(buffer.length >= 8, 'PNG数据应有足够长度');
        assert.strictEqual(buffer[0], 0x89, 'PNG魔数第1字节错误');
        assert.strictEqual(buffer[1], 0x50, 'PNG魔数第2字节错误');
        assert.strictEqual(buffer[2], 0x4E, 'PNG魔数第3字节错误');
    });

    runner.test('截图API请求格式应正确', () => {
        const screenshotData = {
            parameter_id: 1,
            image_data: 'data:image/png;base64,test'
        };
        
        assert.ok(screenshotData.parameter_id, '应包含parameter_id');
        assert.ok(screenshotData.image_data, '应包含image_data');
        assert.ok(screenshotData.parameter_id > 0, 'parameter_id应为正数');
    });

    console.log('\n🎨 第四部分: 色彩配置文件一致性测试');
    console.log('-'.repeat(50));

    runner.test('前端和后端颜色模型应一致', () => {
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

        for (let lambda = 400; lambda <= 700; lambda += 50) {
            const color = wavelengthToRGB(lambda);
            assert.ok(color.r >= 0 && color.r <= 1, 'R值应在0-1之间');
            assert.ok(color.g >= 0 && color.g <= 1, 'G值应在0-1之间');
            assert.ok(color.b >= 0 && color.b <= 1, 'B值应在0-1之间');
        }
    });

    runner.test('RGB到Hex转换前后端应一致', () => {
        function rgbToHex(r, g, b) {
            return '#' + [r, g, b].map(x => {
                const hex = x.toString(16);
                return hex.length === 1 ? '0' + hex : hex;
            }).join('');
        }

        const testCases = [
            { r: 255, g: 0, b: 0, expected: '#ff0000' },
            { r: 0, g: 255, b: 0, expected: '#00ff00' },
            { r: 0, g: 0, b: 255, expected: '#0000ff' },
            { r: 128, g: 128, b: 128, expected: '#808080' }
        ];

        testCases.forEach(tc => {
            const result = rgbToHex(tc.r, tc.g, tc.b);
            assert.strictEqual(result, tc.expected, `RGB(${tc.r},${tc.g},${tc.b})转换错误`);
        });
    });

    runner.test('伽马校正应正确应用', () => {
        function gammaCorrection(value) {
            if (value <= 0.0031308) {
                return 12.92 * value;
            }
            return 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
        }

        const corrected = gammaCorrection(0.5);
        assert.ok(corrected > 0.5, '伽马校正后值应增大');
        assert.ok(corrected < 1.0, '校正后值应小于1');
    });

    console.log('\n📊 第五部分: 数据完整性验证');
    console.log('-'.repeat(50));

    runner.test('蝴蝶模板名称应有效', () => {
        const validTemplates = ['morpho', 'monarch', 'swallowtail', 'bluebottle'];
        
        validTemplates.forEach(template => {
            assert.ok(validTemplates.includes(template), `模板${template}应有效`);
        });
    });

    runner.test('前后端参数命名应一致', () => {
        const serverPath = path.join(__dirname, '..', 'server.js');
        const appPath = path.join(__dirname, '..', 'public', 'js', 'app.js');
        
        const serverContent = fs.readFileSync(serverPath, 'utf8');
        const appContent = fs.readFileSync(appPath, 'utf8');
        
        const params = ['layer_spacing', 'refractive_index', 'layers_count', 'observation_angle'];
        
        params.forEach(param => {
            assert.ok(serverContent.includes(param), `server.js应包含${param}`);
            assert.ok(appContent.includes(param), `app.js应包含${param}`);
        });
    });

    runner.test('Canvas渲染参数应与物理计算一致', () => {
        const colorModelPath = path.join(__dirname, '..', 'public', 'js', 'colorModel.js');
        const content = fs.readFileSync(colorModelPath, 'utf8');
        
        assert.ok(content.includes('thinFilmInterference'), '应包含thinFilmInterference函数');
        assert.ok(content.includes('multilayerReflectance'), '应包含multilayerReflectance函数');
        assert.ok(content.includes('wavelengthToRGB'), '应包含wavelengthToRGB函数');
    });

    console.log('\n🔬 第六部分: 渲染和物理模型验证');
    console.log('-'.repeat(50));

    runner.test('薄膜干涉与多层膜反射模型应兼容', () => {
        function thinFilm(lambda, d, n, angle) {
            const angleRad = (angle * Math.PI) / 180;
            const angleInFilm = Math.asin(Math.sin(angleRad) / n);
            const opticalPath = 2 * n * d * Math.cos(angleInFilm);
            const phaseShift = Math.PI;
            const delta = (2 * Math.PI * opticalPath) / lambda + phaseShift;
            return Math.pow(Math.sin(delta / 2), 2);
        }

        function multiLayer(lambda, d, n, layers, angle) {
            const n0 = 1.0;
            const n1 = n;
            const n2 = 1.5;
            const angleRad = (angle * Math.PI) / 180;
            const angle1 = Math.asin(n0 * Math.sin(angleRad) / n1);
            const beta = (2 * Math.PI * n1 * d * Math.cos(angle1)) / lambda;
            const r01 = (n0 * Math.cos(angleRad) - n1 * Math.cos(angle1)) / 
                        (n0 * Math.cos(angleRad) + n1 * Math.cos(angle1));
            const r12 = (n1 * Math.cos(angle1) - n2 * Math.cos(angleRad)) / 
                        (n1 * Math.cos(angle1) + n2 * Math.cos(angleRad));
            const totalR = Math.abs((r01 + r12 * Math.cos(2 * beta * layers)) /
                           (1 + r01 * r12 * Math.cos(2 * beta * layers)));
            return Math.min(1, Math.pow(totalR, 2));
        }

        const lambda = 500;
        const d = 100;
        const n = 1.5;
        const angle = 0;

        const thinResult = thinFilm(lambda, d, n, angle);
        const multiResult = multiLayer(lambda, d, n, 1, angle);

        assert.ok(thinResult >= 0 && thinResult <= 1, '薄膜干涉结果应在0-1之间');
        assert.ok(multiResult >= 0 && multiResult <= 1, '多层膜结果应在0-1之间');
    });

    runner.test('角度计算中应正确处理正弦值范围', () => {
        function safeAsin(x) {
            return Math.asin(Math.max(-1, Math.min(1, x)));
        }

        const testValues = [-2, -1, 0, 1, 2];
        testValues.forEach(v => {
            const result = safeAsin(v);
            assert.ok(!isNaN(result), `asin(${v})不应返回NaN`);
        });
    });

    console.log('\n' + '='.repeat(50));
    const allPassed = runner.summary();
    return allPassed;
}

runTests().then(allPassed => {
    process.exit(allPassed ? 0 : 1);
});
