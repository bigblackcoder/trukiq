/**
 * Prediction Services - Central Export
 *
 * Three-layer AI prediction engine for load profitability:
 * 1. PhysicsEngine - First-principles fuel calculation
 * 2. PersonalizationEngine - Driver-specific adjustments
 * 3. NetworkBlender - Collective intelligence integration
 * 4. LocalInferenceEngine - Orchestrator
 */

export { PhysicsEngine, physicsEngine } from './PhysicsEngine.js';
export { PersonalizationEngine, personalizationEngine } from './PersonalizationEngine.js';
export { NetworkBlender, networkBlender } from './NetworkBlender.js';
export { LocalInferenceEngine, localInferenceEngine } from './LocalInferenceEngine.js';

// Default export for convenience
export { localInferenceEngine as default } from './LocalInferenceEngine.js';
