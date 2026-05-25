class Complex {
    constructor(real, imag = 0) {
        this.real = real;
        this.imag = imag;
    }

    add(other) {
        return new Complex(this.real + other.real, this.imag + other.imag);
    }

    sub(other) {
        return new Complex(this.real - other.real, this.imag - other.imag);
    }

    mul(other) {
        return new Complex(
            this.real * other.real - this.imag * other.imag,
            this.real * other.imag + this.imag * other.real
        );
    }

    div(other) {
        const denom = other.real * other.real + other.imag * other.imag;
        return new Complex(
            (this.real * other.real + this.imag * other.imag) / denom,
            (this.imag * other.real - this.real * other.imag) / denom
        );
    }

    scale(factor) {
        return new Complex(this.real * factor, this.imag * factor);
    }

    conjugate() {
        return new Complex(this.real, -this.imag);
    }

    abs() {
        return Math.sqrt(this.real * this.real + this.imag * this.imag);
    }

    exp() {
        const e = Math.exp(this.real);
        return new Complex(e * Math.cos(this.imag), e * Math.sin(this.imag));
    }

    static fromPolar(magnitude, angle) {
        return new Complex(magnitude * Math.cos(angle), magnitude * Math.sin(angle));
    }

    static zero() {
        return new Complex(0, 0);
    }

    static one() {
        return new Complex(1, 0);
    }
}

class Matrix2x2 {
    constructor(m00, m01, m10, m11) {
        this.m00 = m00;
        this.m01 = m01;
        this.m10 = m10;
        this.m11 = m11;
    }

    mul(other) {
        return new Matrix2x2(
            this.m00.mul(other.m00).add(this.m01.mul(other.m10)),
            this.m00.mul(other.m01).add(this.m01.mul(other.m11)),
            this.m10.mul(other.m00).add(this.m11.mul(other.m10)),
            this.m10.mul(other.m01).add(this.m11.mul(other.m11))
        );
    }

    determinant() {
        return this.m00.mul(this.m11).sub(this.m01.mul(this.m10));
    }

    static identity() {
        return new Matrix2x2(
            Complex.one(), Complex.zero(),
            Complex.zero(), Complex.one()
        );
    }
}

class OpticalLayer {
    constructor(refractiveIndex, thickness = 0, name = 'layer') {
        this.n = refractiveIndex;
        this.thickness = thickness;
        this.name = name;
    }

    getCosTheta(incidentAngle, lambda) {
        const n0 = 1.0;
        const sinTheta = n0 * Math.sin(incidentAngle) / this.n;
        const sinClamped = Math.max(-1, Math.min(1, sinTheta));
        return Math.sqrt(1 - sinClamped * sinClamped);
    }

    getPhaseThickness(incidentAngle, lambda) {
        const cosTheta = this.getCosTheta(incidentAngle, lambda);
        return (2 * Math.PI * this.n * this.thickness * cosTheta) / lambda;
    }

    getTransferMatrix(incidentAngle, lambda, polarization = 's') {
        if (this.thickness <= 0) {
            return Matrix2x2.identity();
        }

        const phase = this.getPhaseThickness(incidentAngle, lambda);
        const cosTheta = this.getCosTheta(incidentAngle, lambda);
        
        const eta = this.n * cosTheta;
        
        const cos = new Complex(Math.cos(phase));
        const sin = new Complex(0, Math.sin(phase));
        
        return new Matrix2x2(
            cos,
            sin.div(new Complex(eta)),
            sin.scale(eta),
            cos
        );
    }
}

class Interface {
    static fresnelCoefficients(n1, n2, incidentAngle, polarization = 's') {
        const sinTheta1 = Math.sin(incidentAngle);
        const sinTheta2 = n1 * sinTheta1 / n2;
        const sinClamped = Math.max(-1, Math.min(1, sinTheta2));
        const cosTheta1 = Math.cos(incidentAngle);
        const cosTheta2 = Math.sqrt(1 - sinClamped * sinClamped);
        
        let r, t;
        
        if (polarization === 's') {
            const denom = n1 * cosTheta1 + n2 * cosTheta2;
            if (Math.abs(denom) < 1e-10) {
                r = 1;
                t = 0;
            } else {
                r = (n1 * cosTheta1 - n2 * cosTheta2) / denom;
                t = (2 * n1 * cosTheta1) / denom;
            }
        } else {
            const denom = n2 * cosTheta1 + n1 * cosTheta2;
            if (Math.abs(denom) < 1e-10) {
                r = 1;
                t = 0;
            } else {
                r = (n2 * cosTheta1 - n1 * cosTheta2) / denom;
                t = (2 * n1 * cosTheta1) / denom;
            }
        }
        
        return { r, t };
    }

    static getInterfaceMatrix(n1, n2, incidentAngle, polarization = 's') {
        const { r, t } = this.fresnelCoefficients(n1, n2, incidentAngle, polarization);
        
        const rC = new Complex(r);
        const tC = new Complex(t);
        const one = Complex.one();
        
        return new Matrix2x2(
            one.add(rC).div(tC.scale(2)),
            rC.sub(one).div(tC.scale(2)),
            rC.sub(one).div(tC.scale(2)),
            one.add(rC).div(tC.scale(2))
        );
    }
}

class LayerStack {
    constructor(n0 = 1.0, nSubstrate = 1.5) {
        this.n0 = n0;
        this.nSubstrate = nSubstrate;
        this.layers = [];
        this.polarization = 's';
    }

    addLayer(refractiveIndex, thickness, name = null) {
        const layer = new OpticalLayer(
            refractiveIndex,
            thickness,
            name || `layer_${this.layers.length + 1}`
        );
        this.layers.push(layer);
        return this;
    }

    addRepeatingUnit(unitLayers, repeatCount) {
        for (let i = 0; i < repeatCount; i++) {
            for (const layer of unitLayers) {
                this.addLayer(layer.n, layer.thickness, `${layer.name}_${i + 1}`);
            }
        }
        return this;
    }

    setPolarization(polarization) {
        this.polarization = polarization;
        return this;
    }

    clear() {
        this.layers = [];
        return this;
    }

    calculateOverallMatrix(angleDeg, lambda) {
        const incidentAngle = (angleDeg * Math.PI) / 180;
        let totalMatrix = Matrix2x2.identity();
        
        let currentN = this.n0;
        let currentAngle = incidentAngle;
        
        for (const layer of this.layers) {
            const interfaceMatrix = Interface.getInterfaceMatrix(
                currentN, layer.n, currentAngle, this.polarization
            );
            
            const sinNext = Math.max(-1, Math.min(1, currentN * Math.sin(currentAngle) / layer.n));
            const angleNext = Math.asin(sinNext);
            
            const layerMatrix = layer.getTransferMatrix(angleNext, lambda, this.polarization);
            
            totalMatrix = totalMatrix.mul(interfaceMatrix).mul(layerMatrix);
            
            currentN = layer.n;
            currentAngle = angleNext;
        }
        
        const finalInterface = Interface.getInterfaceMatrix(
            currentN, this.nSubstrate, currentAngle, this.polarization
        );
        totalMatrix = totalMatrix.mul(finalInterface);
        
        return totalMatrix;
    }

    calculateReflectance(angleDeg, lambda) {
        const matrix = this.calculateOverallMatrix(angleDeg, lambda);
        const r = matrix.m10.div(matrix.m00);
        const t = Complex.one().div(matrix.m00);
        const reflectance = Math.pow(r.abs(), 2);
        const transmittance = Math.pow(t.abs(), 2);
        const total = Math.max(1e-10, reflectance + transmittance);
        const normalizedReflectance = reflectance / total;
        return Math.max(0, Math.min(1, normalizedReflectance));
    }

    calculateTransmittance(angleDeg, lambda) {
        const matrix = this.calculateOverallMatrix(angleDeg, lambda);
        const r = matrix.m10.div(matrix.m00);
        const t = Complex.one().div(matrix.m00);
        const reflectance = Math.pow(r.abs(), 2);
        const transmittance = Math.pow(t.abs(), 2);
        const total = Math.max(1e-10, reflectance + transmittance);
        const normalizedTransmittance = transmittance / total;
        return Math.max(0, Math.min(1, normalizedTransmittance));
    }

    calculateSpectrum(angleDeg, lambdaMin = 380, lambdaMax = 780, step = 5) {
        const spectrum = [];
        for (let lambda = lambdaMin; lambda <= lambdaMax; lambda += step) {
            const reflectance = this.calculateReflectance(angleDeg, lambda);
            spectrum.push({ lambda, reflectance });
        }
        return spectrum;
    }

    toRgbSpectrum(angleDeg) {
        const spectrum = this.calculateSpectrum(angleDeg, 380, 780, 5);
        return LayerStack.Util.spectrumToRGB(spectrum);
    }

    static get Util() {
        return {
            wavelengthToRGB(lambda) {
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
                    r = 0; g = 0; b = 0;
                }

                let factor;
                if (lambda >= 380 && lambda < 420) {
                    factor = 0.3 + 0.7 * (lambda - 380) / (420 - 380);
                } else if (lambda >= 420 && lambda < 700) {
                    factor = 1;
                } else if (lambda >= 700 && lambda <= 780) {
                    factor = 0.3 + 0.7 * (780 - lambda) / (780 - 700);
                } else {
                    factor = 0;
                }

                const gamma = (value) => {
                    if (value <= 0.0031308) return 12.92 * value;
                    return 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
                };

                r = Math.round(255 * gamma(r * factor));
                g = Math.round(255 * gamma(g * factor));
                b = Math.round(255 * gamma(b * factor));

                return { r, g, b };
            },

            spectrumToRGB(spectrum) {
                let r = 0, g = 0, b = 0;
                let totalWeight = 0;

                for (const point of spectrum) {
                    const color = this.wavelengthToRGB(point.lambda);
                    const weight = point.reflectance;
                    r += color.r * weight;
                    g += color.g * weight;
                    b += color.b * weight;
                    totalWeight += weight;
                }

                if (totalWeight > 0) {
                    r = Math.round(r / totalWeight);
                    g = Math.round(g / totalWeight);
                    b = Math.round(b / totalWeight);
                }

                return {
                    r: Math.min(255, Math.max(0, r)),
                    g: Math.min(255, Math.max(0, g)),
                    b: Math.min(255, Math.max(0, b))
                };
            },

            rgbToHex(r, g, b) {
                return '#' + [r, g, b].map(x => {
                    const hex = x.toString(16);
                    return hex.length === 1 ? '0' + hex : hex;
                }).join('');
            }
        };
    }

    static createButterflyWing(layerSpacing, refractiveIndex, layersCount) {
        const stack = new LayerStack(1.0, 1.5);
        
        for (let i = 0; i < layersCount; i++) {
            stack.addLayer(refractiveIndex, layerSpacing, `scale_${i + 1}`);
            if (i < layersCount - 1) {
                stack.addLayer(1.0, layerSpacing, `air_${i + 1}`);
            }
        }
        
        return stack;
    }

    static createThinFilm(thickness, refractiveIndex) {
        const stack = new LayerStack(1.0, 1.5);
        stack.addLayer(refractiveIndex, thickness, 'film');
        return stack;
    }

    static createDichroicFilter(layerList) {
        const stack = new LayerStack(1.0, 1.5);
        layerList.forEach((layer, i) => {
            stack.addLayer(layer.n, layer.thickness, layer.name || `layer_${i + 1}`);
        });
        return stack;
    }
}

class StructuralColorModel {
    constructor() {
        this.lambdaMin = 380;
        this.lambdaMax = 780;
        this.n_air = 1.0;
    }

    wavelengthToRGB(lambda) {
        return LayerStack.Util.wavelengthToRGB(lambda);
    }

    gammaCorrection(value) {
        if (value <= 0.0031308) {
            return 12.92 * value;
        }
        return 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
    }

    thinFilmInterference(layerSpacing, refractiveIndex, angleDeg, lambda) {
        const stack = LayerStack.createThinFilm(layerSpacing, refractiveIndex);
        return stack.calculateReflectance(angleDeg, lambda);
    }

    multilayerReflectance(layerSpacing, refractiveIndex, layersCount, angleDeg, lambda) {
        const stack = LayerStack.createButterflyWing(layerSpacing, refractiveIndex, layersCount);
        return stack.calculateReflectance(angleDeg, lambda);
    }

    calculateSpectrum(layerSpacing, refractiveIndex, layersCount, angleDeg) {
        const stack = LayerStack.createButterflyWing(layerSpacing, refractiveIndex, layersCount);
        return stack.calculateSpectrum(angleDeg, this.lambdaMin, this.lambdaMax, 5);
    }

    spectrumToRGB(spectrum) {
        return LayerStack.Util.spectrumToRGB(spectrum);
    }

    getRefractiveSpectrum(baseIndex, angleDeg) {
        const spectrum = [];
        const step = 5;
        
        for (let lambda = this.lambdaMin; lambda <= this.lambdaMax; lambda += step) {
            const dispersion = 0.05 * Math.pow(400 / lambda, 2) - 0.05;
            const n = baseIndex + dispersion;
            spectrum.push({ lambda, n });
        }
        
        return spectrum;
    }

    createCustomStack() {
        return new LayerStack();
    }

    static get LayerStack() {
        return LayerStack;
    }

    static get OpticalLayer() {
        return OpticalLayer;
    }

    static get Interface() {
        return Interface;
    }
}

function rgbToHex(r, g, b) {
    return LayerStack.Util.rgbToHex(r, g, b);
}

function lerpColor(color1, color2, t) {
    return {
        r: Math.round(color1.r + (color2.r - color1.r) * t),
        g: Math.round(color1.g + (color2.g - color1.g) * t),
        b: Math.round(color1.b + (color2.b - color1.b) * t)
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        Complex,
        Matrix2x2,
        OpticalLayer,
        Interface,
        LayerStack,
        StructuralColorModel
    };
}
