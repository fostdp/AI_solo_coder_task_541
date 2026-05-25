class WingTemplates {
    constructor() {
        this.templates = {
            morpho: {
                name: '闪蝶',
                wingShape: this.createMorphoShape(),
                veins: this.createMorphoVeins(),
                scales: this.createMorphoScales(),
                baseColor: { r: 30, g: 144, b: 255 }
            },
            monarch: {
                name: '帝王蝶',
                wingShape: this.createMonarchShape(),
                veins: this.createMonarchVeins(),
                scales: this.createMonarchScales(),
                baseColor: { r: 255, g: 140, b: 0 }
            },
            swallowtail: {
                name: '凤蝶',
                wingShape: this.createSwallowtailShape(),
                veins: this.createSwallowtailVeins(),
                scales: this.createSwallowtailScales(),
                baseColor: { r: 0, g: 128, b: 128 }
            },
            bluebottle: {
                name: '青凤蝶',
                wingShape: this.createBluebottleShape(),
                veins: this.createBluebottleVeins(),
                scales: this.createBluebottleScales(),
                baseColor: { r: 0, g: 191, b: 255 }
            }
        };
    }

    getTemplate(name) {
        return this.templates[name] || this.templates.morpho;
    }

    createMorphoShape() {
        return (ctx, centerX, centerY, scale) => {
            ctx.beginPath();
            
            ctx.moveTo(centerX, centerY - 180 * scale);
            ctx.bezierCurveTo(
                centerX + 100 * scale, centerY - 150 * scale,
                centerX + 180 * scale, centerY - 50 * scale,
                centerX + 160 * scale, centerY + 50 * scale
            );
            ctx.bezierCurveTo(
                centerX + 140 * scale, centerY + 120 * scale,
                centerX + 80 * scale, centerY + 160 * scale,
                centerX, centerY + 140 * scale
            );
            ctx.bezierCurveTo(
                centerX - 80 * scale, centerY + 160 * scale,
                centerX - 140 * scale, centerY + 120 * scale,
                centerX - 160 * scale, centerY + 50 * scale
            );
            ctx.bezierCurveTo(
                centerX - 180 * scale, centerY - 50 * scale,
                centerX - 100 * scale, centerY - 150 * scale,
                centerX, centerY - 180 * scale
            );
            
            ctx.closePath();
        };
    }

    createMorphoVeins() {
        return (ctx, centerX, centerY, scale) => {
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY - 180 * scale);
            ctx.lineTo(centerX, centerY + 140 * scale);
            ctx.stroke();
            
            const veinEndpoints = [
                { x: 80, y: -100 }, { x: 120, y: -30 }, { x: 140, y: 30 }, { x: 130, y: 90 },
                { x: -80, y: -100 }, { x: -120, y: -30 }, { x: -140, y: 30 }, { x: -130, y: 90 }
            ];
            
            veinEndpoints.forEach(point => {
                ctx.beginPath();
                ctx.moveTo(centerX, centerY - 20 * scale);
                ctx.quadraticCurveTo(
                    centerX + point.x * scale * 0.6,
                    centerY + (point.y - 50) * scale * 0.5,
                    centerX + point.x * scale,
                    centerY + point.y * scale
                );
                ctx.stroke();
            });
        };
    }

    createMorphoScales() {
        const scales = [];
        for (let i = 0; i < 200; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 30 + Math.random() * 120;
            scales.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.7 - 20,
                size: 3 + Math.random() * 4,
                rotation: Math.random() * Math.PI
            });
        }
        return scales;
    }

    createMonarchShape() {
        return (ctx, centerX, centerY, scale) => {
            ctx.beginPath();
            
            ctx.moveTo(centerX, centerY - 160 * scale);
            ctx.bezierCurveTo(
                centerX + 90 * scale, centerY - 140 * scale,
                centerX + 150 * scale, centerY - 60 * scale,
                centerX + 140 * scale, centerY + 30 * scale
            );
            ctx.bezierCurveTo(
                centerX + 130 * scale, centerY + 100 * scale,
                centerX + 70 * scale, centerY + 150 * scale,
                centerX, centerY + 160 * scale
            );
            ctx.bezierCurveTo(
                centerX - 70 * scale, centerY + 150 * scale,
                centerX - 130 * scale, centerY + 100 * scale,
                centerX - 140 * scale, centerY + 30 * scale
            );
            ctx.bezierCurveTo(
                centerX - 150 * scale, centerY - 60 * scale,
                centerX - 90 * scale, centerY - 140 * scale,
                centerX, centerY - 160 * scale
            );
            
            ctx.closePath();
        };
    }

    createMonarchVeins() {
        return (ctx, centerX, centerY, scale) => {
            ctx.strokeStyle = 'rgba(50, 20, 0, 0.5)';
            ctx.lineWidth = 3;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY - 160 * scale);
            ctx.lineTo(centerX, centerY + 160 * scale);
            ctx.stroke();
            
            const veins = [
                { cx: 60, cy: -80, ex: 120, ey: -20 },
                { cx: 80, cy: -10, ex: 130, ey: 40 },
                { cx: 90, cy: 50, ex: 110, ey: 100 },
                { cx: -60, cy: -80, ex: -120, ey: -20 },
                { cx: -80, cy: -10, ex: -130, ey: 40 },
                { cx: -90, cy: 50, ex: -110, ey: 100 }
            ];
            
            veins.forEach(v => {
                ctx.beginPath();
                ctx.moveTo(centerX, centerY);
                ctx.quadraticCurveTo(
                    centerX + v.cx * scale, centerY + v.cy * scale,
                    centerX + v.ex * scale, centerY + v.ey * scale
                );
                ctx.stroke();
            });
        };
    }

    createMonarchScales() {
        const scales = [];
        for (let i = 0; i < 180; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 25 + Math.random() * 110;
            scales.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.75,
                size: 4 + Math.random() * 3,
                rotation: Math.random() * Math.PI
            });
        }
        return scales;
    }

    createSwallowtailShape() {
        return (ctx, centerX, centerY, scale) => {
            ctx.beginPath();
            
            ctx.moveTo(centerX, centerY - 190 * scale);
            ctx.bezierCurveTo(
                centerX + 110 * scale, centerY - 160 * scale,
                centerX + 170 * scale, centerY - 70 * scale,
                centerX + 150 * scale, centerY + 40 * scale
            );
            ctx.bezierCurveTo(
                centerX + 130 * scale, centerY + 110 * scale,
                centerX + 90 * scale, centerY + 170 * scale,
                centerX + 50 * scale, centerY + 200 * scale
            );
            ctx.lineTo(centerX, centerY + 170 * scale);
            ctx.lineTo(centerX - 50 * scale, centerY + 200 * scale);
            ctx.bezierCurveTo(
                centerX - 90 * scale, centerY + 170 * scale,
                centerX - 130 * scale, centerY + 110 * scale,
                centerX - 150 * scale, centerY + 40 * scale
            );
            ctx.bezierCurveTo(
                centerX - 170 * scale, centerY - 70 * scale,
                centerX - 110 * scale, centerY - 160 * scale,
                centerX, centerY - 190 * scale
            );
            
            ctx.closePath();
        };
    }

    createSwallowtailVeins() {
        return (ctx, centerX, centerY, scale) => {
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY - 190 * scale);
            ctx.lineTo(centerX, centerY + 170 * scale);
            ctx.stroke();
            
            const veins = [
                { cx: 70, cy: -100, ex: 140, ey: -30 },
                { cx: 90, cy: -20, ex: 145, ey: 50 },
                { cx: 100, cy: 60, ex: 120, ey: 120 },
                { cx: 60, cy: 120, ex: 50, ey: 180 },
                { cx: -70, cy: -100, ex: -140, ey: -30 },
                { cx: -90, cy: -20, ex: -145, ey: 50 },
                { cx: -100, cy: 60, ex: -120, ey: 120 },
                { cx: -60, cy: 120, ex: -50, ey: 180 }
            ];
            
            veins.forEach(v => {
                ctx.beginPath();
                ctx.moveTo(centerX, centerY - 10 * scale);
                ctx.quadraticCurveTo(
                    centerX + v.cx * scale, centerY + v.cy * scale,
                    centerX + v.ex * scale, centerY + v.ey * scale
                );
                ctx.stroke();
            });
        };
    }

    createSwallowtailScales() {
        const scales = [];
        for (let i = 0; i < 220; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 35 + Math.random() * 130;
            scales.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.7 - 10,
                size: 2.5 + Math.random() * 3.5,
                rotation: Math.random() * Math.PI
            });
        }
        return scales;
    }

    createBluebottleShape() {
        return (ctx, centerX, centerY, scale) => {
            ctx.beginPath();
            
            ctx.moveTo(centerX, centerY - 170 * scale);
            ctx.bezierCurveTo(
                centerX + 100 * scale, centerY - 150 * scale,
                centerX + 160 * scale, centerY - 60 * scale,
                centerX + 150 * scale, centerY + 35 * scale
            );
            ctx.bezierCurveTo(
                centerX + 135 * scale, centerY + 105 * scale,
                centerX + 85 * scale, centerY + 155 * scale,
                centerX + 40 * scale, centerY + 185 * scale
            );
            ctx.lineTo(centerX, centerY + 165 * scale);
            ctx.lineTo(centerX - 40 * scale, centerY + 185 * scale);
            ctx.bezierCurveTo(
                centerX - 85 * scale, centerY + 155 * scale,
                centerX - 135 * scale, centerY + 105 * scale,
                centerX - 150 * scale, centerY + 35 * scale
            );
            ctx.bezierCurveTo(
                centerX - 160 * scale, centerY - 60 * scale,
                centerX - 100 * scale, centerY - 150 * scale,
                centerX, centerY - 170 * scale
            );
            
            ctx.closePath();
        };
    }

    createBluebottleVeins() {
        return (ctx, centerX, centerY, scale) => {
            ctx.strokeStyle = 'rgba(0, 30, 60, 0.4)';
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY - 170 * scale);
            ctx.lineTo(centerX, centerY + 165 * scale);
            ctx.stroke();
            
            const veins = [
                { cx: 65, cy: -90, ex: 135, ey: -25 },
                { cx: 85, cy: -15, ex: 140, ey: 45 },
                { cx: 95, cy: 55, ex: 115, ey: 110 },
                { cx: 55, cy: 115, ex: 40, ey: 170 },
                { cx: -65, cy: -90, ex: -135, ey: -25 },
                { cx: -85, cy: -15, ex: -140, ey: 45 },
                { cx: -95, cy: 55, ex: -115, ey: 110 },
                { cx: -55, cy: 115, ex: -40, ey: 170 }
            ];
            
            veins.forEach(v => {
                ctx.beginPath();
                ctx.moveTo(centerX, centerY - 5 * scale);
                ctx.quadraticCurveTo(
                    centerX + v.cx * scale, centerY + v.cy * scale,
                    centerX + v.ex * scale, centerY + v.ey * scale
                );
                ctx.stroke();
            });
        };
    }

    createBluebottleScales() {
        const scales = [];
        for (let i = 0; i < 210; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 30 + Math.random() * 125;
            scales.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.72 - 15,
                size: 3 + Math.random() * 3,
                rotation: Math.random() * Math.PI
            });
        }
        return scales;
    }
}
