export const MODEL_3D_PRESETS = {
  '': { label: 'None (Standard Photos Only)', value: null },
  headphones: {
    label: 'Studio Headphones (headphones.glb)',
    value: {
      modelUrl: '/models/headphones.glb',
      posterUrl: '/models/posters/headphones.png',
      label: 'Interactive 3D Concept Model',
      scale: 7.8,
      cameraPosition: [0.95, 0.35, 3.0],
      variants: [
        { name: 'Midnight Navy', color: '#212936', metalness: 0.65, roughness: 0.28 },
        { name: 'Brushed Silver', color: '#c4cad4', metalness: 0.85, roughness: 0.22 },
        { name: 'Warm Copper', color: '#8f4720', metalness: 0.78, roughness: 0.26 }
      ]
    }
  },
  smartwatch: {
    label: 'Smartwatch (smartwatch.glb)',
    value: {
      modelUrl: '/models/smartwatch.glb',
      posterUrl: '/models/posters/smartwatch.png',
      label: 'Interactive 3D Concept Model',
      scale: 12.5,
      cameraPosition: [0, 1.35, 2.8],
      variants: [
        { name: 'Obsidian Titanium', color: '#2b323d', metalness: 0.88, roughness: 0.24 },
        { name: 'Natural Titanium', color: '#b8bec8', metalness: 0.90, roughness: 0.20 },
        { name: 'Deep Bronze', color: '#7b4827', metalness: 0.84, roughness: 0.26 }
      ]
    }
  },
  laptop: {
    label: 'Ultrabook Laptop (laptop.glb)',
    value: {
      modelUrl: '/models/laptop.glb',
      posterUrl: '/models/posters/laptop.png',
      label: 'Interactive 3D Concept Model',
      scale: 4.9,
      cameraPosition: [0.6, 1.1, 3.1],
      variants: [
        { name: 'Anodized Silver', color: '#bcc2cc', metalness: 0.88, roughness: 0.24 },
        { name: 'Space Charcoal', color: '#2d333d', metalness: 0.85, roughness: 0.28 }
      ]
    }
  },
  speaker: {
    label: 'Smart Speaker (speaker.glb)',
    value: {
      modelUrl: '/models/speaker.glb',
      posterUrl: '/models/posters/speaker.png',
      label: 'Interactive 3D Concept Model',
      scale: 8.6,
      cameraPosition: [0, 0.85, 3.1],
      variants: [
        { name: 'Charcoal Fabric', color: '#2b3240', metalness: 0.12, roughness: 0.84 },
        { name: 'Stone Gray', color: '#7a8290', metalness: 0.10, roughness: 0.86 }
      ]
    }
  },
  smartphone: {
    label: 'Smartphone (smartphone.glb)',
    value: {
      modelUrl: '/models/smartphone.glb',
      posterUrl: '/models/posters/smartphone.png',
      label: 'Interactive 3D Concept Model',
      scale: 10.2,
      cameraPosition: [1.6, 0.55, 2.7],
      variants: [
        { name: 'Graphite Titanium', color: '#303742', metalness: 0.86, roughness: 0.24 },
        { name: 'Silver Titanium', color: '#c4c9d1', metalness: 0.90, roughness: 0.20 }
      ]
    }
  }
}

export function detectPresetKey(modelUrl = '') {
  const match = Object.entries(MODEL_3D_PRESETS).find(([, entry]) => entry.value?.modelUrl === modelUrl)
  return match ? match[0] : ''
}
