import type { VFSNode } from '../core/types';

const NOW = '2026-12-29T15:30:00.000Z';

export const INITIAL_VFS_NODES: VFSNode[] = [
  // Root Partitions matching the 16 GB ROM Architecture
  {
    id: 'root',
    name: '/',
    parentId: null,
    type: 'folder',
    sizeBytes: 0,
    partition: 'system',
    createdAt: NOW,
    modifiedAt: NOW,
    readonly: true,
  },
  {
    id: 'dir-system',
    name: 'system',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'system',
    createdAt: NOW,
    modifiedAt: NOW,
    readonly: true,
  },
  {
    id: 'dir-apps',
    name: 'apps',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'apps',
    createdAt: NOW,
    modifiedAt: NOW,
    readonly: true,
  },
  {
    id: 'dir-home',
    name: 'home',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  {
    id: 'dir-config',
    name: 'config',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'config',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  {
    id: 'dir-cache',
    name: 'cache',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'cache',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  {
    id: 'dir-packages',
    name: 'packages',
    parentId: 'root',
    type: 'folder',
    sizeBytes: 0,
    partition: 'packages',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  // User folders
  {
    id: 'dir-pictures',
    name: 'Pictures',
    parentId: 'dir-home',
    type: 'folder',
    sizeBytes: 0,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  {
    id: 'dir-documents',
    name: 'Documents',
    parentId: 'dir-home',
    type: 'folder',
    sizeBytes: 0,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  {
    id: 'dir-downloads',
    name: 'Downloads',
    parentId: 'dir-home',
    type: 'folder',
    sizeBytes: 0,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
  },
  // Bundled Pictures (real optimized JPEGs in /public/assets)
  {
    id: 'img-alpine-dawn',
    name: 'Alpine_Dawn.jpg',
    parentId: 'dir-pictures',
    type: 'file',
    mimeType: 'image/jpeg',
    sizeBytes: 247 * 1024,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    assetUrl: './assets/photo_alpine_dawn.jpg',
    meta: { width: 1248, height: 832, format: 'JPEG', source: 'bundled' },
  },
  {
    id: 'img-pavilion-arch',
    name: 'Curved_Pavilion.jpg',
    parentId: 'dir-pictures',
    type: 'file',
    mimeType: 'image/jpeg',
    sizeBytes: 172 * 1024,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    assetUrl: './assets/photo_pavilion_arch.jpg',
    meta: { width: 1248, height: 832, format: 'JPEG', source: 'bundled' },
  },
  {
    id: 'img-coastal-dusk',
    name: 'Coastal_Dusk.jpg',
    parentId: 'dir-pictures',
    type: 'file',
    mimeType: 'image/jpeg',
    sizeBytes: 207 * 1024,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    assetUrl: './assets/photo_coastal_dusk.jpg',
    meta: { width: 1248, height: 832, format: 'JPEG', source: 'bundled' },
  },
  {
    id: 'img-ar-terrace',
    name: 'Daylight_Terrace.jpg',
    parentId: 'dir-pictures',
    type: 'file',
    mimeType: 'image/jpeg',
    sizeBytes: 137 * 1024,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    assetUrl: './assets/ar_terrace_outdoor.jpg',
    meta: { width: 1344, height: 756, format: 'JPEG', source: 'bundled' },
  },
  {
    id: 'img-vr-sanctuary',
    name: 'VR_Sanctuary.jpg',
    parentId: 'dir-pictures',
    type: 'file',
    mimeType: 'image/jpeg',
    sizeBytes: 37 * 1024,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    assetUrl: './assets/vr_horizon_space.jpg',
    meta: { width: 1344, height: 756, format: 'JPEG', source: 'bundled' },
  },
  // Documents & System Specs
  {
    id: 'doc-welcome',
    name: 'CURVEOS_Overview.txt',
    parentId: 'dir-documents',
    type: 'file',
    mimeType: 'text/plain',
    sizeBytes: 620,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    content: `CURVEOS — WindAR Spatial Computing Operating System\n"Your digital world, beyond the screen."\n\nPhysical Display Geometry (@ ~1.0 m focus):\n- Main Display:              45 cm x 30 cm\n- Left Secondary Display:    30 cm x 10 cm (1 cm left gap)\n- Physical Home Button:       5 cm x  2 cm\n- Colour Adjustment Display: 10 cm x  2 cm\n\nInteraction Rule:\nHold any primary control for 5.0 seconds to activate.\nIn this desktop prototype, mouse/touch drives the forefinger reticle.\n`,
    meta: { format: 'TXT', source: 'bundled' },
  },
  {
    id: 'doc-sports-notes',
    name: 'Match_Notes.txt',
    parentId: 'dir-documents',
    type: 'file',
    mimeType: 'text/plain',
    sizeBytes: 245,
    partition: 'user',
    createdAt: NOW,
    modifiedAt: NOW,
    content: `CURVEOS Sports Mode Notes\n- Keep clear optical sightlines during outdoor playback.\n- Sports Mode intentionally omits health/medical monitoring.\n- Use the tactical board and scoreboard for live match tracking.\n`,
    meta: { format: 'TXT', source: 'bundled' },
  },
  {
    id: 'cfg-windar',
    name: 'windar-display.conf',
    parentId: 'dir-config',
    type: 'file',
    mimeType: 'text/plain',
    sizeBytes: 318,
    partition: 'config',
    createdAt: NOW,
    modifiedAt: NOW,
    content: `[windar.geometry]\nviewing_distance_cm = 100\nmain_display_cm = 45x30\nleft_secondary_cm = 30x10\nleft_gap_cm = 1\nhome_button_cm = 5x2\ncolour_adjust_cm = 10x2\nblur_effects = disabled\n\n[interaction]\nprimary_input = forefinger\nhold_activation_ms = 5000\n`,
    meta: { format: 'CONF', source: 'bundled' },
  },
  {
    id: 'sys-build',
    name: 'release.manifest',
    parentId: 'dir-system',
    type: 'file',
    mimeType: 'text/plain',
    sizeBytes: 280,
    partition: 'system',
    createdAt: NOW,
    modifiedAt: NOW,
    readonly: true,
    content: `OS=CURVEOS\nEXPERIENCE=WindAR\nVERSION=0.1.0-alpha\nRUNTIME=Web-Spatial-Prototype (Non-bootable)\nTARGET_STORAGE=16GB_ROM\nNATIVE_PATH=Linux-Wayland-OpenXR / Android-XR\n`,
    meta: { format: 'MANIFEST', source: 'bundled' },
  },
  {
    id: 'pkg-readme',
    name: 'staging_policy.txt',
    parentId: 'dir-packages',
    type: 'file',
    mimeType: 'text/plain',
    sizeBytes: 196,
    partition: 'packages',
    createdAt: NOW,
    modifiedAt: NOW,
    readonly: true,
    content: `Reserved 1.5 GB ROM staging partition for future signed CURVEOS packages (.cospkg).\nStore app installs in this prototype are simulated in localStorage.\n`,
    meta: { format: 'TXT', source: 'bundled' },
  },
];

export function getChildNodes(nodes: VFSNode[], parentId: string): VFSNode[] {
  return nodes
    .filter((n) => n.parentId === parentId)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

export function getBreadcrumb(nodes: VFSNode[], folderId: string): VFSNode[] {
  const map = new Map(nodes.map((n) => [n.id, n]));
  const chain: VFSNode[] = [];
  let cur = map.get(folderId);
  while (cur) {
    chain.unshift(cur);
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
  }
  return chain;
}

export function getPartitionMeasuredBytes(nodes: VFSNode[]): Record<VFSNode['partition'], number> {
  const totals: Record<VFSNode['partition'], number> = {
    system: 0,
    apps: 0,
    user: 0,
    config: 0,
    cache: 0,
    packages: 0,
  };
  for (const n of nodes) {
    if (n.type === 'file') totals[n.partition] += n.sizeBytes;
  }
  return totals;
}
