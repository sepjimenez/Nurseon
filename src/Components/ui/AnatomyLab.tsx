import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnatomyLab, SYSTEM_COLORS } from '../../hooks/useAnatomyLab';
import '../../Styles/PagesStyle/AnatomyLab.css';

interface BodyRegionDef {
  id: string;
  label: string;
  points: string;
  labelX: number;
  labelY: number;
}

// Simplified anterior human-body clickable regions (SVG polygon coordinates).
const BODY_REGIONS: BodyRegionDef[] = [
  { id: 'head', label: 'Head', points: '121,22 179,22 186,68 172,96 128,96 114,68', labelX: 150, labelY: 60 },
  { id: 'neck', label: 'Neck', points: '129,96 171,96 175,116 125,116', labelX: 150, labelY: 106 },
  { id: 'chest', label: 'Chest', points: '93,116 207,116 214,182 205,254 95,254 86,182', labelX: 150, labelY: 185 },
  { id: 'abdomen', label: 'Abdomen', points: '95,254 205,254 216,354 84,354', labelX: 150, labelY: 300 },
  { id: 'pelvis', label: 'Pelvis', points: '84,354 216,354 224,414 76,414', labelX: 150, labelY: 384 },
  { id: 'shoulder_l', label: 'Shoulder', points: '62,116 93,117 88,178 56,178', labelX: 74, labelY: 150 },
  { id: 'shoulder_r', label: 'Shoulder', points: '238,116 207,117 212,178 244,178', labelX: 226, labelY: 150 },
  { id: 'upper_arm_l', label: 'Upper Arm', points: '56,178 88,180 85,248 52,248', labelX: 70, labelY: 214 },
  { id: 'upper_arm_r', label: 'Upper Arm', points: '244,178 212,180 215,248 248,248', labelX: 230, labelY: 214 },
  { id: 'forearm_l', label: 'Forearm', points: '52,248 85,250 82,328 49,328', labelX: 68, labelY: 288 },
  { id: 'forearm_r', label: 'Forearm', points: '248,248 215,250 218,328 251,328', labelX: 232, labelY: 288 },
  { id: 'hand_l', label: 'Hand', points: '49,328 82,330 79,370 46,370', labelX: 64, labelY: 350 },
  { id: 'hand_r', label: 'Hand', points: '251,328 218,330 221,370 254,370', labelX: 236, labelY: 350 },
  { id: 'thigh_l', label: 'Thigh', points: '76,414 94,416 109,525 68,525', labelX: 88, labelY: 470 },
  { id: 'thigh_r', label: 'Thigh', points: '224,414 206,416 191,525 232,525', labelX: 212, labelY: 470 },
  { id: 'knee_l', label: 'Knee', points: '68,525 109,525 112,542 65,542', labelX: 88, labelY: 534 },
  { id: 'knee_r', label: 'Knee', points: '232,525 191,525 188,542 235,542', labelX: 212, labelY: 534 },
  { id: 'leg_l', label: 'Leg', points: '65,542 112,542 116,607 61,607', labelX: 88, labelY: 578 },
  { id: 'leg_r', label: 'Leg', points: '235,542 188,542 184,607 239,607', labelX: 212, labelY: 578 },
  { id: 'foot_l', label: 'Foot', points: '61,607 116,607 122,618 55,618', labelX: 88, labelY: 613 },
  { id: 'foot_r', label: 'Foot', points: '239,607 184,607 178,618 245,618', labelX: 212, labelY: 613 },
];

const AnatomyLab: React.FC = () => {
  const navigate = useNavigate();
  const lab = useAnatomyLab();
  const [hoverRegion, setHoverRegion] = useState<string | null>(null);

  const {
    systems,
    structures,
    layers,
    loading,
    errorMessage,
    selectedSystem,
    setSelectedSystem,
    selectedRegionId,
    selectedStructure,
    structureLoading,
    searchQuery,
    searchResults,
    searching,
    searchActive,
    activeLayers,
    zoom,
    regionStructures,
    activeRegion,
    openStructure,
    handleSearch,
    setSearchActive,
    resolveSearchResult,
    toggleLayer,
    selectRegion,
    resetExplorer,
    askNurseTutor,
    zoomIn,
    zoomOut,
    resetZoom,
  } = lab;

  const systemIdForCategory = (category?: string): string | undefined => {
    if (!category) return undefined;
    return systems.find((s) => s.name === category)?.id;
  };

  // Highlight color for a region based on which active anatomical layers it belongs to.
  const regionLayerColor = (regionId: string): string | undefined => {
    const structs = structures.filter((s) => s.region === regionId);
    for (const s of structs) {
      const sysId = systemIdForCategory(s.category);
      if (sysId && activeLayers.includes(sysId)) {
        return SYSTEM_COLORS[sysId] || '#94a3b8';
      }
    }
    return undefined;
  };

  return (
    <div className="anatomy-wrapper">
      <header className="anatomy-action-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
        <div className="anatomy-title-group">
          <h1 className="anatomy-section-heading">Anatomy &amp; Clinical Lab</h1>
          <p className="anatomy-section-subheading">
            Explore the human body interactively — select structures, inspect systems, and review clinical relevance.
          </p>
        </div>
      </header>

      {loading ? (
        <div className="anatomy-loading">
          <div className="smart-notes-loading-spinner"></div>
          <span>Loading the anatomy explorer...</span>
        </div>
      ) : errorMessage && structures.length === 0 ? (
        <div className="anatomy-error">{errorMessage}</div>
      ) : (
        <>
          {/* Control bar: search + body system navigation */}
          <div className="anatomy-control-bar">
            <div className="anatomy-search-wrap">
              <input
                type="text"
                className="anatomy-search-input"
                placeholder="Search structures (e.g., femur, heart, brain)..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                onFocus={() => searchQuery.trim() && setSearchActive(true)}
              />
              {searching && <span className="anatomy-search-spinner" />}
              {searchActive && searchQuery.trim() && (
                <div className="anatomy-search-results">
                  {searchResults.length === 0 ? (
                    <div className="anatomy-search-empty">
                      {searching ? 'Searching...' : 'No structures found.'}
                    </div>
                  ) : (
                    searchResults.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className="anatomy-search-item"
                        onClick={() => resolveSearchResult(r)}
                      >
                        <span className="anatomy-search-name">{r.name}</span>
                        <span className="anatomy-search-meta">{r.category} · {r.location}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="anatomy-system-tabs">
              <button
                type="button"
                className={`anatomy-system-tab${selectedSystem === 'all' ? ' active' : ''}`}
                onClick={() => setSelectedSystem('all')}
              >
                Full Body
              </button>
              {systems.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`anatomy-system-tab${selectedSystem === s.id ? ' active' : ''}`}
                  onClick={() => setSelectedSystem(s.id)}
                >
                  {s.name.replace(' System', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="anatomy-lab-layout">
            {/* Body map viewer */}
            <div className="anatomy-viewer">
              <div className="anatomy-viewer-toolbar">
                <span className="anatomy-viewer-title">Interactive Body Map</span>
                <div className="anatomy-viewer-tools">
                  <button type="button" onClick={zoomOut} disabled={zoom <= 0.6} title="Zoom out">−</button>
                  <span className="anatomy-zoom-label">{Math.round(zoom * 100)}%</span>
                  <button type="button" onClick={zoomIn} disabled={zoom >= 2.5} title="Zoom in">+</button>
                  <button type="button" onClick={resetZoom} title="Reset view">⤢</button>
                  <button type="button" onClick={resetExplorer} className="anatomy-reset-btn" title="Return to full body">
                    ⟲ Full Body
                  </button>
                </div>
              </div>

              <div className="anatomy-canvas" style={{ transform: `scale(${zoom})` }}>
                <svg viewBox="-15 0 330 660" className="anatomy-svg" role="img" aria-label="Interactive human body map">
                  {/* Base silhouette */}
                  <path
                    d="M150,18 C120,18 114,58 113,96 L127,96 L127,116 L93,116 C78,116 73,180 86,258 L95,354 L76,414 C70,470 68,525 65,542 L61,607 L55,618 L122,618 L116,607 L112,542 L109,525 L150,640 L191,525 L188,542 L184,607 L178,618 L245,618 L239,607 L235,542 L232,525 L224,414 L205,354 L214,258 C227,180 222,116 207,116 L173,116 L173,96 L187,96 C186,58 180,18 150,18 Z"
                    className="anatomy-silhouette"
                  />
                  <text x="150" y="12" textAnchor="middle" className="anatomy-svg-title">Frontal View</text>

                  {/* Clickable regions + layer highlights */}
                  {BODY_REGIONS.map((region) => {
                    const regionStructs = structures.filter((s) => s.region === region.id);
                    const color = regionLayerColor(region.id);
                    const belongsToSystem =
                      selectedSystem === 'all' ||
                      regionStructs.some((s) => systemIdForCategory(s.category) === selectedSystem);
                    const isSelected = selectedRegionId === region.id;
                    const isHover = hoverRegion === region.id;
                    return (
                      <g
                        key={region.id}
                        className={`anatomy-region-group${belongsToSystem ? '' : ' dimmed'}`}
                      >
                        {color && (
                          <polygon points={region.points} fill={color} className="anatomy-layer-overlay" />
                        )}
                        <polygon
                          points={region.points}
                          className={`anatomy-region${isSelected ? ' selected' : ''}${isHover ? ' hover' : ''}`}
                          onClick={() => selectRegion(region.id)}
                          onMouseEnter={() => setHoverRegion(region.id)}
                          onMouseLeave={() => setHoverRegion(null)}
                        />
                        {(isHover || isSelected) && (
                          <text
                            x={region.labelX}
                            y={region.labelY}
                            textAnchor="middle"
                            className={`anatomy-region-label${isSelected ? ' selected' : ''}`}
                          >
                            {region.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Layer toggles */}
              <div className="anatomy-layer-toggles">
                <span className="anatomy-layer-title">Anatomical Layers</span>
                <div className="anatomy-layer-tag-list">
                  {layers.map((layer) => {
                    const color = SYSTEM_COLORS[layer.id] || '#94a3b8';
                    const active = activeLayers.includes(layer.id);
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        className={`anatomy-layer-tag${active ? ' active' : ''}`}
                        style={{ '--layer-color': color } as React.CSSProperties}
                        onClick={() => toggleLayer(layer.id)}
                      >
                        <span className="anatomy-layer-swatch" style={{ backgroundColor: color }} />
                        {layer.name}
                      </button>
                    );
                  })}
                </div>
                <p className="anatomy-layer-hint">
                  Toggle layers to reveal which body regions belong to each system.
                </p>
              </div>
            </div>

            {/* Information panel */}
            <aside className="anatomy-info-panel">
              {selectedStructure ? (
                <div className="anatomy-detail">
                  <div className="anatomy-detail-header">
                    <div>
                      <h2 className="anatomy-detail-name">{selectedStructure.name}</h2>
                      <div className="anatomy-detail-chips">
                        <span className="anatomy-chip">{selectedStructure.category}</span>
                        <span className="anatomy-chip">{selectedStructure.type}</span>
                        <span className="anatomy-chip">{selectedStructure.location}</span>
                      </div>
                    </div>
                    <button type="button" className="anatomy-close-detail" onClick={resetExplorer} title="Clear selection">
                      ✕
                    </button>
                  </div>

                  {structureLoading ? (
                    <div className="anatomy-detail-loading">
                      <div className="smart-notes-loading-spinner small"></div>
                      <span>Loading structure...</span>
                    </div>
                  ) : (
                    <>
                      {selectedStructure.function && (
                        <div className="anatomy-detail-block">
                          <h4>Function</h4>
                          <p>{selectedStructure.function}</p>
                        </div>
                      )}

                      {selectedStructure.key_facts && selectedStructure.key_facts.length > 0 && (
                        <div className="anatomy-detail-block">
                          <h4>Key Facts</h4>
                          <ul>{selectedStructure.key_facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
                        </div>
                      )}

                      {selectedStructure.anatomical_landmarks && selectedStructure.anatomical_landmarks.length > 0 && (
                        <div className="anatomy-detail-block">
                          <h4>Anatomical Landmarks</h4>
                          <div className="anatomy-tag-list">
                            {selectedStructure.anatomical_landmarks.map((l, i) => (
                              <span key={i} className="anatomy-tag">{l}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      {selectedStructure.related_structures_details && selectedStructure.related_structures_details.length > 0 && (
                        <div className="anatomy-detail-block">
                          <h4>Related Structures</h4>
                          <div className="anatomy-related-list">
                            {selectedStructure.related_structures_details.map((rs) => (
                              <button
                                key={rs.id}
                                type="button"
                                className="anatomy-related-item"
                                onClick={() => lab.openStructure(rs.id)}
                              >
                                <span className="anatomy-related-name">{rs.name}</span>
                                <span className="anatomy-related-meta">{rs.category}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        className="anatomy-ask-btn"
                        onClick={() => askNurseTutor(selectedStructure)}
                      >
                        🤖 Ask Nurse Tutor AI
                      </button>
                    </>
                  )}
                </div>
              ) : selectedRegionId ? (
                <div className="anatomy-region-panel">
                  <div className="anatomy-detail-header">
                    <div>
                      <h2 className="anatomy-detail-name">{activeRegion ? activeRegion.label : 'Region'}</h2>
                      <p className="anatomy-region-sub">
                        {regionStructures.length > 0
                          ? `${regionStructures.length} structure(s) located here`
                          : 'Select a structure below'}
                      </p>
                    </div>
                    <button type="button" className="anatomy-close-detail" onClick={resetExplorer} title="Clear">
                      ✕
                    </button>
                  </div>

                  {regionStructures.length === 0 ? (
                    <div className="anatomy-region-empty">
                      This region is currently being mapped. Try a nearby region or use search.
                    </div>
                  ) : (
                    <div className="anatomy-related-list">
                      {regionStructures.map((rs) => (
                        <button
                          key={rs.id}
                          type="button"
                          className="anatomy-related-item"
                          onClick={() => lab.openStructure(rs.id)}
                        >
                          <span className="anatomy-related-name">{rs.name}</span>
                          <span className="anatomy-related-meta">{rs.category}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="anatomy-welcome">
                  <h3>Welcome to the Anatomy Lab</h3>
                  <p>
                    Click any region of the body to explore the anatomical structures there, use the
                    search bar to find a specific structure, or switch body systems and toggle anatomical layers above.
                  </p>
                  <ul className="anatomy-welcome-list">
                    <li>🦴 Click a body region to view its structures</li>
                    <li>🔍 Search to jump straight to any structure</li>
                    <li>🗂️ Switch body systems and toggle anatomical layers</li>
                    <li>🤖 Ask Nurse Tutor AI for deeper clinical insight</li>
                  </ul>
                </div>
              )}
            </aside>
          </div>

          <div className="case-disclaimer-banner">
            <div className="case-disclaimer-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <p className="case-disclaimer-text">
              <strong className="disclaimer-highlight">Educational Purposes Only:</strong> Anatomy &amp; clinical content is provided to support learning. Always verify with authoritative anatomy references and clinical practice guidelines.
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default AnatomyLab;

