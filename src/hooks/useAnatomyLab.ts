// hooks/useAnatomyLab.ts
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config/api.config';
import { loadPersistedState, savePersistedState } from '../utils/persistence';
import {
  LOCAL_SYSTEMS,
  LOCAL_STRUCTURE_SUMMARIES,
  LOCAL_REGIONS,
  LOCAL_LAYERS,
  getLocalStructureDetail,
  localSearchStructures,
} from '../data/anatomyData';

export interface AnatomySystem {
  id: string;
  name: string;
  description: string;
}

export interface StructureSummary {
  id: string;
  name: string;
  category: string;
  type: string;
  location: string;
  region?: string;
}

export interface StructureDetail extends StructureSummary {
  layer?: string;
  function?: string;
  key_facts?: string[];
  anatomical_landmarks?: string[];
  clinical_relevance?: string;
  related_structures?: string[];
  related_structures_details?: StructureSummary[];
}

export interface RegionItem {
  id: string;
  label: string;
  primary?: string | null;
}

export interface LayerItem {
  id: string;
  name: string;
}

// Stable colors used for system / layer highlighting on the body map.
export const SYSTEM_COLORS: Record<string, string> = {
  skeletal_system: '#f59e0b',
  muscular_system: '#ef4444',
  cardiovascular_system: '#ec4899',
  respiratory_system: '#3b82f6',
  digestive_system: '#10b981',
  nervous_system: '#a855f7',
};

export const useAnatomyLab = () => {
  const navigate = useNavigate();

  // Explorer state — initialized from bundled content so the lab is interactive
  // immediately, even before (or without) backend access.
  const [systems, setSystems] = useState<AnatomySystem[]>(LOCAL_SYSTEMS);
  const [structures, setStructures] = useState<StructureSummary[]>(LOCAL_STRUCTURE_SUMMARIES);
  const [regions, setRegions] = useState<RegionItem[]>(LOCAL_REGIONS);
  const [layers, setLayers] = useState<LayerItem[]>(LOCAL_LAYERS);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Explorer state
  const [selectedSystem, setSelectedSystem] = useState<string>('all');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [activeStructureId, setActiveStructureId] = useState<string | null>(null);
  const [selectedStructure, setSelectedStructure] = useState<StructureDetail | null>(null);
  const [structureLoading, setStructureLoading] = useState<boolean>(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<StructureSummary[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [searchActive, setSearchActive] = useState<boolean>(false);

  // Active anatomical layers (used for toggling layers on the body map).
  const [activeLayers, setActiveLayers] = useState<string[]>(() =>
    loadPersistedState<string[]>('anatomyLab.activeLayers', ['skeletal_system'])
  );

  // Zoom level for the body viewport (persisted across sessions).
  const [zoom, setZoom] = useState<number>(() => loadPersistedState<number>('anatomyLab.zoom', 1));

  useEffect(() => {
    savePersistedState('anatomyLab.activeLayers', activeLayers);
  }, [activeLayers]);

  useEffect(() => {
    savePersistedState('anatomyLab.zoom', zoom);
  }, [zoom]);

  const applyLocalData = () => {
    setSystems(LOCAL_SYSTEMS);
    setStructures(LOCAL_STRUCTURE_SUMMARIES);
    setRegions(LOCAL_REGIONS);
    setLayers(LOCAL_LAYERS);
  };

  const loadAll = useCallback(async () => {
    // Bundled content is already applied (state initializers); try the API to upgrade.
    setErrorMessage('');
    try {
      const [systemsRes, structuresRes, regionsRes, layersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/anatomy/systems`).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/anatomy/structures`).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/anatomy/regions`).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/anatomy/layers`).then((r) => r.json()),
      ]);
      const valid =
        Array.isArray(systemsRes) && systemsRes.length > 0 &&
        Array.isArray(structuresRes) && structuresRes.length > 0 &&
        Array.isArray(regionsRes) && regionsRes.length > 0 &&
        Array.isArray(layersRes) && layersRes.length > 0;
      if (valid) {
        setSystems(systemsRes);
        setStructures(structuresRes);
        setRegions(regionsRes);
        setLayers(layersRes);
      }
    } catch (error) {
      console.warn('Anatomy API unavailable; using bundled content.', error);
      applyLocalData();
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openStructure = useCallback(async (structureId: string) => {
    setActiveStructureId(structureId);
    setStructureLoading(true);
    setErrorMessage('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/anatomy/structure/${structureId}`);
      if (!res.ok) {
        throw new Error('Structure not found');
      }
      const detail: StructureDetail = await res.json();
      setSelectedStructure(detail);
    } catch (error) {
      const local = getLocalStructureDetail(structureId);
      if (local) {
        setSelectedStructure(local);
      } else {
        console.error('Failed to load structure detail:', error);
        setErrorMessage('Unable to load the selected structure.');
        setSelectedStructure(null);
      }
    } finally {
      setStructureLoading(false);
    }
  }, []);

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      const trimmed = query.trim();
      if (!trimmed) {
        setSearchResults([]);
        setSearchActive(false);
        return;
      }
      setSearching(true);
      setSearchActive(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/anatomy/search?query=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setSearchResults(list.length > 0 ? list : localSearchStructures(trimmed));
      } catch (error) {
        console.warn('Anatomy search API unavailable; using bundled content.', error);
        setSearchResults(localSearchStructures(trimmed));
      } finally {
        setSearching(false);
      }
    },
    []
  );

  const resolveSearchResult = (result: StructureSummary) => {
    setSearchActive(false);
    setSearchQuery('');
    setSearchResults([]);
    if (result.region) {
      setSelectedRegionId(result.region);
    }
    openStructure(result.id);
  };

  const toggleLayer = (layerId: string) => {
    setActiveLayers((prev) =>
      prev.includes(layerId) ? prev.filter((l) => l !== layerId) : [...prev, layerId]
    );
  };

  const selectRegion = (regionId: string) => {
    setSelectedRegionId(regionId);
    // If the region maps to exactly one structure, open it directly.
    const regionStructures = structures.filter((s) => s.region === regionId);
    if (regionStructures.length === 1) {
      openStructure(regionStructures[0].id);
    }
  };

  const resetExplorer = () => {
    setSelectedRegionId(null);
    setActiveStructureId(null);
    setSelectedStructure(null);
    setSelectedSystem('all');
    setSearchQuery('');
    setSearchResults([]);
    setSearchActive(false);
  };

  // Structures belonging to the currently selected region.
  const regionStructures = selectedRegionId
    ? structures.filter((s) => s.region === selectedRegionId)
    : [];

  const activeRegion = regions.find((r) => r.id === selectedRegionId) || null;

  // Ask Nurse Tutor AI about a structure by pre-filling the Nurse Tutor chat.
  const askNurseTutor = (structure: StructureSummary) => {
    const question = `Explain the ${structure.name} (${structure.category}, ${structure.type || 'structure'}) located in the ${structure.location}. Include its function, key facts, anatomical landmarks, and clinical relevance for nursing practice.`;
    savePersistedState('nurseonAI.userInput', question);
    navigate('/nurseon-ai');
  };

  const zoomIn = () => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)));
  const zoomOut = () => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)));
  const resetZoom = () => setZoom(1);

  return {
    systems,
    structures,
    regions,
    layers,
    loading,
    errorMessage,
    selectedSystem,
    setSelectedSystem,
    selectedRegionId,
    activeStructureId,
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
  };
};
