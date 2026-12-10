export type HardwareBrand = 'AMD' | 'Intel' | 'NVIDIA'
export type HardwareKind = 'desktop' | 'mobile' | 'integrated'
export type HardwareEntry = [name: string, brand: HardwareBrand, kind: HardwareKind]
