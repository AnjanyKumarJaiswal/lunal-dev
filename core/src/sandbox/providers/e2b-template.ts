/**
 * Our E2B template's size: one resizable template, which each sandbox sizes
 * at create (cpuCount up to maxCpuCount, memoryMB up to maxMemoryMB). The
 * build script (scripts/build-e2b-template.ts) builds it with these, and the
 * provider offers the sizes that fit. The maximums are E2B Hobby's: 8 vCPU,
 * 8 GB.
 */
export const E2B_TEMPLATE_SIZE = { cpuCount: 2, memoryMB: 2048, maxCpuCount: 8, maxMemoryMB: 8192 } as const
