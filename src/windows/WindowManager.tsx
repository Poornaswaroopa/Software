import React from 'react';
import { FileManagerApp } from '../apps/FileManagerApp';
import { FirefoxApp } from '../apps/FirefoxApp';
import { ImagesApp } from '../apps/ImagesApp';
import { JioHotstarApp } from '../apps/JioHotstarApp';
import { SettingsApp } from '../apps/SettingsApp';
import { SteamApp } from '../apps/SteamApp';
import { StoreApp } from '../apps/StoreApp';
import { YouTubeApp } from '../apps/YouTubeApp';
import type { WindowInstance } from '../core/types';
import { useOS } from '../state/OSContext';
import { SpatialWindow } from './SpatialWindow';

function renderAppContent(win: WindowInstance) {
  switch (win.appId) {
    case 'firefox':
      return <FirefoxApp win={win} />;
    case 'images':
      return <ImagesApp win={win} />;
    case 'youtube':
      return <YouTubeApp />;
    case 'store':
      return <StoreApp />;
    case 'steam':
      return <SteamApp />;
    case 'file-manager':
      return <FileManagerApp />;
    case 'jiohotstar':
      return <JioHotstarApp />;
    case 'settings':
      return <SettingsApp />;
  }
}

export const WindowManager: React.FC = () => {
  const { windows } = useOS();

  return (
    <div className="window-layer">
      {windows.map((win) => (
        <SpatialWindow key={win.id} win={win}>
          {renderAppContent(win)}
        </SpatialWindow>
      ))}
    </div>
  );
};
