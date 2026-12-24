import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../config/api.config';
import { savePersistedState } from '../../utils/persistence';

export interface AnatomySystem { id: string; name: string; description: string }
export interface StructureSummary {
  id: string; name: string; category: string; type: string; location: string;
  region: string; system_id: string;
}
export interface StructureDetail extends StructureSummary {
  layer?: string; function?: string; key_facts?: string[]; anatomical_landmarks?: string[];
  clinical_relevance?: string; related_structures?: string[];
  related_structures_details?: StructureSummary[];
}
export interface RegionItem {
  id: string; label: string; primary?: string | null; overview: string;
  landmarks: string[]; clinical_relevance: string; sources: { title: string; url: string }[];
}
interface Catalog {
  systems: AnatomySystem[]; structures: StructureDetail[]; regions: RegionItem[];
  layers: { id: string; name: string }[];
}
const empty: Catalog = { systems: [], structures: [], regions: [], layers: [] };

export const useAnatomyLab = () => {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<Catalog>(empty);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selectedSystem, setSelectedSystem] = useState('all');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const [activeLayers, setActiveLayers] = useState<string[]>(['skeletal_system']);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setErrorMessage('');
    void (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/anatomy/catalog`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
        });
        if (!response.ok) throw new Error('Catalog unavailable');
        const data: Catalog = await response.json();
        if (![data.systems, data.structures, data.regions, data.layers].every(v => Array.isArray(v) && v.length)) {
          throw new Error('Incomplete catalog');
        }
        if (!controller.signal.aborted) setCatalog(data);
      } catch {
        if (!controller.signal.aborted) setErrorMessage('We could not load anatomy content. Please retry.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const { systems, structures, regions, layers } = catalog;
  const matchesSystem = (s: StructureSummary) => selectedSystem === 'all' || s.system_id === selectedSystem;
  const searchResults = searchQuery.trim()
    ? structures.filter(s => matchesSystem(s) && (s.name + ' ' + s.location).toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : [];
  const regionStructures = structures.filter(s => s.region === selectedRegionId && matchesSystem(s));
  const raw = structures.find(s => s.id === selectedId);
  const selectedStructure = raw ? { ...raw, related_structures_details: structures.filter(s => raw.related_structures?.includes(s.id)) } : null;
  const activeRegion = regions.find(r => r.id === selectedRegionId) || null;

  const selectRegion = (id: string) => {
    setSelectedRegionId(id); setSelectedId(null); setSearchActive(false);
  };
  const resolveSearchResult = (s: StructureSummary) => {
    setSelectedRegionId(s.region); setSelectedId(s.id); setSearchQuery(''); setSearchActive(false);
  };
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query); setSearchActive(!!query.trim());
  }, []);
  const resetExplorer = () => {
    setSelectedRegionId(null); setSelectedId(null); setSelectedSystem('all');
    setSearchQuery(''); setSearchActive(false);
  };
  const askNurseTutor = (s: StructureSummary) => {
    savePersistedState('nurseonAI.userInput', `Explain the ${s.name} in the ${s.location}, including function, landmarks, and nursing relevance.`);
    navigate('/nurseon-ai');
  };
  return {
    systems, structures, regions, layers, loading, errorMessage, retry: () => setAttempt(a => a + 1),
    selectedSystem, setSelectedSystem: (id: string) => { setSelectedSystem(id); setSelectedId(null); },
    selectedRegionId, selectedStructure, activeRegion, regionStructures,
    structureLoading: false, searchQuery, searchResults, searching: false, searchActive, setSearchActive,
    activeLayers, zoom, handleSearch, resolveSearchResult, selectRegion, resetExplorer, askNurseTutor,
    toggleLayer: (id: string) => setActiveLayers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]),
    zoomIn: () => setZoom(z => Math.min(2.5, +(z + 0.15).toFixed(2))),
    zoomOut: () => setZoom(z => Math.max(0.6, +(z - 0.15).toFixed(2))),
    resetZoom: () => setZoom(1),
  };
};
