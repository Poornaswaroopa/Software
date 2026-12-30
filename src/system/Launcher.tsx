import React from 'react';
import { APP_REGISTRY, CORE_APP_IDS } from '../apps/registry';
import { AppIcon, SysIcon } from '../components/Icons';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

/**
 * Floating WindAR Application Launcher.
 * Displays the 7 mandatory CURVEOS applications + Settings shortcut.
 * All launches require a 5.0-second forefinger hold.
 */
export const Launcher: React.FC = () => {
  const { openApp, windows, settings, setMode } = useOS();

  const isRunning = (appId: string) => windows.some((w) => w.appId === appId);

  return (
    <div className="windar-launcher-area">
      <div className="windar-launcher-grid" role="grid" aria-label="CURVEOS Applications">
        {CORE_APP_IDS.map((appId) => {
          const manifest = APP_REGISTRY[appId];
          const open = isRunning(appId);
          return (
            <HoldAction
              key={appId}
              id={`launch-${appId}`}
              label={manifest.name}
              onActivate={() => openApp(appId)}
              className={`launcher-tile ${open ? 'is-open' : ''}`}
            >
              <span className="launcher-icon-wrap">
                <AppIcon appId={appId} size={30} />
              </span>
              <span className="launcher-label">{manifest.shortName}</span>
              {open && <span className="launcher-running-dot" aria-label="Running" />}
            </HoldAction>
          );
        })}

        {/* Eighth slot balances the 4×2 grid with System Settings */}
        <HoldAction
          id="launch-settings"
          label="Settings"
          onActivate={() => openApp('settings')}
          className={`launcher-tile ${isRunning('settings') ? 'is-open' : ''}`}
        >
          <span className="launcher-icon-wrap">
            <AppIcon appId="settings" size={30} />
          </span>
          <span className="launcher-label">Settings</span>
          {isRunning('settings') && <span className="launcher-running-dot" aria-label="Running" />}
        </HoldAction>
      </div>

      {/* Distinct VR Sanctuary Orbital Quick Dock */}
      {settings.mode === 'vr' && settings.vr.showOrbitDock && (
        <div className="vr-orbit-dock" aria-label="VR Spatial Orbit Dock">
          <HoldAction
            label="Images"
            onActivate={() => openApp('images')}
            className="vr-orbit-btn"
            showInlineBadge={false}
          >
            <AppIcon appId="images" size={18} />
          </HoldAction>
          <HoldAction
            label="YouTube"
            onActivate={() => openApp('youtube')}
            className="vr-orbit-btn"
            showInlineBadge={false}
          >
            <AppIcon appId="youtube" size={18} />
          </HoldAction>
          <HoldAction
            label="AR Mode"
            onActivate={() => setMode('ar')}
            className="vr-orbit-btn"
            showInlineBadge={false}
          >
            <SysIcon.AR size={15} />
          </HoldAction>
          <HoldAction
            label="Sports Mode"
            onActivate={() => setMode('sports')}
            className="vr-orbit-btn"
            showInlineBadge={false}
          >
            <SysIcon.Sports size={15} />
          </HoldAction>
          <HoldAction
            label="Files"
            onActivate={() => openApp('file-manager')}
            className="vr-orbit-btn"
            showInlineBadge={false}
          >
            <AppIcon appId="file-manager" size={18} />
          </HoldAction>
        </div>
      )}
    </div>
  );
};
