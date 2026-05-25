class ButterflyWingApp {
    constructor() {
        this.colorModel = new StructuralColorModel();
        this.templates = new WingTemplates();
        
        this.currentTemplate = 'morpho';
        this.layerSpacing = 200;
        this.refractiveIndex = 1.55;
        this.layersCount = 6;
        this.observationAngle = 0;
        
        this.isDragging = false;
        this.lastMouseX = 0;
        
        this.initCanvas();
        this.initControls();
        this.initModal();
        this.render();
    }

    initCanvas() {
        this.wingCanvas = document.getElementById('wingCanvas');
        this.wingCtx = this.wingCanvas.getContext('2d');
        this.spectrumCanvas = document.getElementById('spectrumCanvas');
        this.spectrumCtx = this.spectrumCanvas.getContext('2d');
        
        this.wingCanvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.wingCanvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.wingCanvas.addEventListener('mouseup', () => this.onMouseUp());
        this.wingCanvas.addEventListener('mouseleave', () => this.onMouseUp());
    }

    initControls() {
        const templateSelect = document.getElementById('templateSelect');
        templateSelect.addEventListener('change', (e) => {
            this.currentTemplate = e.target.value;
            this.render();
        });

        const layerSpacingSlider = document.getElementById('layerSpacing');
        layerSpacingSlider.addEventListener('input', (e) => {
            this.layerSpacing = parseFloat(e.target.value);
            document.getElementById('spacingValue').textContent = this.layerSpacing;
            this.render();
        });

        const refractiveIndexSlider = document.getElementById('refractiveIndex');
        refractiveIndexSlider.addEventListener('input', (e) => {
            this.refractiveIndex = parseFloat(e.target.value);
            document.getElementById('refractiveValue').textContent = this.refractiveIndex.toFixed(2);
            this.render();
        });

        const layersCountSlider = document.getElementById('layersCount');
        layersCountSlider.addEventListener('input', (e) => {
            this.layersCount = parseInt(e.target.value);
            document.getElementById('layersValue').textContent = this.layersCount;
            this.render();
        });

        const angleSlider = document.getElementById('observationAngle');
        angleSlider.addEventListener('input', (e) => {
            this.observationAngle = parseFloat(e.target.value);
            document.getElementById('angleValue').textContent = this.observationAngle;
            document.getElementById('currentAngle').textContent = this.observationAngle + '°';
            this.render();
        });

        document.getElementById('saveParams').addEventListener('click', () => this.saveParameters());
        document.getElementById('saveScreenshot').addEventListener('click', () => this.saveScreenshot());
        document.getElementById('loadHistory').addEventListener('click', () => this.showHistory());
    }

    initModal() {
        const modal = document.getElementById('historyModal');
        const closeBtn = document.querySelector('.close');
        
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }

    onMouseDown(e) {
        this.isDragging = true;
        this.lastMouseX = e.clientX;
    }

    onMouseMove(e) {
        if (this.isDragging) {
            const deltaX = e.clientX - this.lastMouseX;
            this.observationAngle = Math.max(0, Math.min(80, this.observationAngle + deltaX * 0.3));
            this.observationAngle = Math.round(this.observationAngle);
            
            document.getElementById('observationAngle').value = this.observationAngle;
            document.getElementById('angleValue').textContent = this.observationAngle;
            document.getElementById('currentAngle').textContent = this.observationAngle + '°';
            
            this.lastMouseX = e.clientX;
            this.render();
        }
    }

    onMouseUp() {
        this.isDragging = false;
    }

    render() {
        this.renderWing();
        this.renderSpectrum();
    }

    renderWing() {
        const ctx = this.wingCtx;
        const canvas = this.wingCanvas;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const scale = 1.2;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 300);
        gradient.addColorStop(0, 'rgba(15, 23, 42, 0.8)');
        gradient.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const template = this.templates.getTemplate(this.currentTemplate);

        const spectrum = this.colorModel.calculateSpectrum(
            this.layerSpacing,
            this.refractiveIndex,
            this.layersCount,
            this.observationAngle
        );
        const structuralColor = this.colorModel.spectrumToRGB(spectrum);

        const wingGradient = ctx.createRadialGradient(
            centerX, centerY - 50, 0,
            centerX, centerY, 200
        );
        
        const baseColor = template.baseColor;
        wingGradient.addColorStop(0, `rgba(${Math.round((baseColor.r + structuralColor.r) / 2)}, ${Math.round((baseColor.g + structuralColor.g) / 2)}, ${Math.round((baseColor.b + structuralColor.b) / 2)}, 0.9)`);
        wingGradient.addColorStop(0.5, `rgba(${structuralColor.r}, ${structuralColor.g}, ${structuralColor.b}, 0.8)`);
        wingGradient.addColorStop(1, `rgba(${Math.round(structuralColor.r * 0.6)}, ${Math.round(structuralColor.g * 0.6)}, ${Math.round(structuralColor.b * 0.6)}, 0.7)`);

        template.wingShape(ctx, centerX, centerY, scale);
        ctx.fillStyle = wingGradient;
        ctx.fill();

        this.renderIridescence(ctx, centerX, centerY, scale, structuralColor);

        template.veins(ctx, centerX, centerY, scale);

        this.renderScales(ctx, centerX, centerY, scale, template.scales, structuralColor);

        ctx.globalCompositeOperation = 'source-over';
    }

    renderIridescence(ctx, centerX, centerY, scale, baseColor) {
        ctx.globalCompositeOperation = 'screen';
        
        for (let i = 0; i < 5; i++) {
            const angleOffset = i * 20;
            const angleColor = this.colorModel.calculateSpectrum(
                this.layerSpacing + i * 10,
                this.refractiveIndex,
                this.layersCount,
                this.observationAngle + angleOffset
            );
            const color = this.colorModel.spectrumToRGB(angleColor);
            
            const gradient = ctx.createRadialGradient(
                centerX + (i - 2) * 30, centerY - 30, 0,
                centerX + (i - 2) * 30, centerY - 30, 150
            );
            gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${0.15 - i * 0.02})`);
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        }
    }

    renderScales(ctx, centerX, centerY, scale, scales, baseColor) {
        scales.forEach(scaleData => {
            const x = centerX + scaleData.x * scale;
            const y = centerY + scaleData.y * scale;
            const size = scaleData.size * scale;
            
            const distance = Math.sqrt(scaleData.x * scaleData.x + scaleData.y * scaleData.y);
            const angleFactor = Math.min(1, distance / 100) + 0.5;
            
            const spectrum = this.colorModel.calculateSpectrum(
                this.layerSpacing + Math.random() * 20,
                this.refractiveIndex,
                this.layersCount,
                this.observationAngle + (Math.random() - 0.5) * 20
            );
            const color = this.colorModel.spectrumToRGB(spectrum);
            
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(scaleData.rotation);
            
            ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.4 + Math.random() * 0.3})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, size * 2, size, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        });
    }

    renderSpectrum() {
        const ctx = this.spectrumCtx;
        const canvas = this.spectrumCanvas;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const spectrum = this.colorModel.calculateSpectrum(
            this.layerSpacing,
            this.refractiveIndex,
            this.layersCount,
            this.observationAngle
        );

        ctx.beginPath();
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;

        const maxReflectance = Math.max(...spectrum.map(s => s.reflectance));
        
        spectrum.forEach((point, index) => {
            const x = (point.lambda - 380) / (780 - 380) * canvas.width;
            const y = canvas.height - (point.reflectance / (maxReflectance || 1)) * (canvas.height - 20);
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();

        const color = this.colorModel.spectrumToRGB(spectrum);
        const hexColor = rgbToHex(color.r, color.g, color.b);
        
        document.getElementById('colorPreview').style.backgroundColor = hexColor;
        document.getElementById('colorHex').textContent = '颜色: ' + hexColor;

        const gradient = ctx.createLinearGradient(0, canvas.height - 10, canvas.width, canvas.height - 10);
        for (let lambda = 380; lambda <= 780; lambda += 10) {
            const c = this.colorModel.wavelengthToRGB(lambda);
            const position = (lambda - 380) / (780 - 380);
            gradient.addColorStop(position, `rgb(${c.r}, ${c.g}, ${c.b})`);
        }
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
    }

    async saveParameters() {
        try {
            const response = await fetch('/api/parameters', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    template_name: this.currentTemplate,
                    layer_spacing: this.layerSpacing,
                    refractive_index: this.refractiveIndex,
                    layers_count: this.layersCount,
                    observation_angle: this.observationAngle
                })
            });

            const result = await response.json();
            if (result.id) {
                alert('参数保存成功！ID: ' + result.id);
            }
        } catch (error) {
            console.error('保存参数失败:', error);
            alert('保存参数失败，请确保服务器已启动');
        }
    }

    async saveScreenshot() {
        try {
            const imageData = this.wingCanvas.toDataURL('image/png');
            
            const paramResponse = await fetch('/api/parameters', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    template_name: this.currentTemplate,
                    layer_spacing: this.layerSpacing,
                    refractive_index: this.refractiveIndex,
                    layers_count: this.layersCount,
                    observation_angle: this.observationAngle
                })
            });

            const paramResult = await paramResponse.json();
            
            const screenshotResponse = await fetch('/api/screenshots', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    parameter_id: paramResult.id,
                    image_data: imageData,
                    embed_icc: true
                })
            });

            const screenshotResult = await screenshotResponse.json();
            if (screenshotResult.id) {
                alert('截图保存成功！ID: ' + screenshotResult.id);
            }
        } catch (error) {
            console.error('保存截图失败:', error);
            alert('保存截图失败，请确保服务器已启动');
        }
    }

    async showHistory() {
        try {
            const response = await fetch('/api/parameters');
            const result = await response.json();
            
            const historyList = document.getElementById('historyList');
            historyList.innerHTML = '';

            if (result.parameters.length === 0) {
                historyList.innerHTML = '<p style="color: #94a3b8; text-align: center;">暂无历史记录</p>';
            } else {
                result.parameters.forEach(param => {
                    const item = document.createElement('div');
                    item.className = 'history-item';
                    item.innerHTML = `
                        <div class="history-item-header">
                            <span class="history-item-title">${this.templates.getTemplate(param.template_name).name} - ID: ${param.id}</span>
                            <span class="history-item-date">${new Date(param.created_at).toLocaleString()}</span>
                        </div>
                        <div class="history-item-params">
                            <span>层间距: ${param.layer_spacing}nm</span>
                            <span>折射率: ${param.refractive_index}</span>
                            <span>层数: ${param.layers_count}</span>
                            <span>角度: ${param.observation_angle}°</span>
                        </div>
                        <div class="history-item-actions">
                            <button class="load-btn" data-id="${param.id}">加载</button>
                            <button class="delete-btn" data-id="${param.id}">删除</button>
                        </div>
                    `;
                    historyList.appendChild(item);
                });

                document.querySelectorAll('.load-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = parseInt(e.target.dataset.id);
                        const param = result.parameters.find(p => p.id === id);
                        if (param) {
                            this.loadParameters(param);
                            document.getElementById('historyModal').style.display = 'none';
                        }
                    });
                });

                document.querySelectorAll('.delete-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const id = e.target.dataset.id;
                        if (confirm('确定要删除这条记录吗？')) {
                            await this.deleteParameters(id);
                            this.showHistory();
                        }
                    });
                });
            }

            document.getElementById('historyModal').style.display = 'block';
        } catch (error) {
            console.error('加载历史记录失败:', error);
            alert('加载历史记录失败，请确保服务器已启动');
        }
    }

    loadParameters(param) {
        this.currentTemplate = param.template_name;
        this.layerSpacing = param.layer_spacing;
        this.refractiveIndex = param.refractive_index;
        this.layersCount = param.layers_count;
        this.observationAngle = param.observation_angle;

        document.getElementById('templateSelect').value = this.currentTemplate;
        document.getElementById('layerSpacing').value = this.layerSpacing;
        document.getElementById('spacingValue').textContent = this.layerSpacing;
        document.getElementById('refractiveIndex').value = this.refractiveIndex;
        document.getElementById('refractiveValue').textContent = this.refractiveIndex.toFixed(2);
        document.getElementById('observationAngle').value = this.observationAngle;
        document.getElementById('angleValue').textContent = this.observationAngle;
        document.getElementById('currentAngle').textContent = this.observationAngle + '°';

        this.render();
    }

    async deleteParameters(id) {
        try {
            await fetch(`/api/parameters/${id}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error('删除参数失败:', error);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new ButterflyWingApp();
});
