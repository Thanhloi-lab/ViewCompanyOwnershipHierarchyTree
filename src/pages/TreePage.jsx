import { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import OwnershipNode from '../OwnershipNode';
import { buildGraph } from '../buildGraph';
import { useData } from '../context/DataContext';

const nodeTypes = { ownershipNode: OwnershipNode };

// ─── Summary Card ──────────────────────────────────────────────────────────
function SummaryCard({ data }) {
  if (!data) return null;
  const summary = data.OwnershipSummary;
  const formatPct = (val) => val != null ? `${Number(val.toFixed(2))}%` : '—';
  const stats = [
    { label: 'Entities', value: data.Ownerships?.length ?? '—', icon: '🏢' },
    { label: 'Relationships', value: data.Relationships?.length ?? '—', icon: '🔗' },
    { label: 'Individuals', value: summary?.IndividualsCount ?? '—', icon: '👤' },
    { label: 'Organizations', value: summary?.OrganizationsCount ?? '—', icon: '🏗️' },
    { label: 'Total Allocated %', value: formatPct(summary.TotalAllocatedOwnershipPercentage), icon: '🎯' },
  ];
  return (
    <div className="summary-card">
      <div className="summary-card-title">Ownership Summary</div>
      <div className="summary-grid">
        {stats.map((s) => (
          <div key={s.label} className="summary-stat">
            <span className="summary-stat-icon">{s.icon}</span>
            <span className="summary-stat-value">{s.value}</span>
            <span className="summary-stat-label">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Detail Panel ──────────────────────────────────────────────────────────
function DetailPanel({ entity, onClose }) {
  if (!entity) return null;
  const isRoot = entity.DegreeOfSeparation === 0;
  const isIndividual = entity.BusinessEntityType === 'Individual';
  const chipClass = isRoot ? 'root' : isIndividual ? 'individual' : 'business';

  const fields = [
    { label: 'Full Name', value: entity.FullName },
    { label: 'Entity Type', value: entity.BusinessEntityType },
    { label: 'Beneficiary Type', value: entity.BeneficiaryType },
    entity.Nationality ? { label: 'Nationality', value: entity.Nationality } : null,
    entity.DateOfBirth ? { label: 'Date of Birth', value: entity.DateOfBirth } : null,
    entity.CountryCode ? { label: 'Country', value: entity.CountryCode } : null,
    { label: 'Degree of Separation', value: entity.DegreeOfSeparation },
    { label: 'Direct Ownership %', value: `${entity.DirectOwnershipPercentage}%` },
    entity.LegalForm ? { label: 'Legal Form', value: entity.LegalForm } : null,
    entity.Status ? { label: 'Status', value: entity.Status } : null,
  ].filter(Boolean);

  return (
    <div className="detail-panel">
      <div className="detail-panel-header">
        <span className="detail-panel-title">Entity Details</span>
        <button className="detail-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="detail-panel-body">
        <div className="detail-type-banner">
          <span className={`detail-chip ${chipClass}`}>
            {isRoot ? '🏢 Root' : isIndividual ? '👤 Individual' : '🏗️ Business'}
          </span>
          <span className="detail-chip degree">Degree&nbsp;{entity.DegreeOfSeparation}</span>
        </div>
        <div className="detail-divider" />
        {fields.map((f) => (
          <div key={f.label} className="detail-field">
            <span className="detail-field-label">{f.label}</span>
            <span className="detail-field-value">{String(f.value)}</span>
          </div>
        ))}
        {entity.FullAddress?.length > 0 && (
          <div className="detail-field">
            <span className="detail-field-label">Address</span>
            <span className="detail-field-value">{entity.FullAddress.join(', ')}</span>
          </div>
        )}
        {entity.ControlOwnershipType && (
          <>
            <div className="detail-divider" />
            <div className="detail-field">
              <span className="detail-field-label">Description</span>
              <span className="detail-field-value muted">{entity.ControlOwnershipType}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Legend ────────────────────────────────────────────────────────────────
function Legend() {
  return (
    <div className="legend">
      <div className="legend-title">Legend</div>
      <div className="legend-item"><div className="legend-swatch root" /><span>Root Entity</span></div>
      <div className="legend-item"><div className="legend-swatch business" /><span>Business</span></div>
      <div className="legend-item"><div className="legend-swatch individual" /><span>Individual</span></div>
    </div>
  );
}

// ─── Tree Page ─────────────────────────────────────────────────────────────
export default function TreePage() {
  const { data, loading, error } = useData();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedEntity, setSelectedEntity] = useState(null);

  // Rebuild graph whenever data changes
  useEffect(() => {
    if (!data) return;
    const { nodes: n, edges: e } = buildGraph(data);
    setNodes(n);
    setEdges(e);
    setSelectedEntity(null);
  }, [data, setNodes, setEdges]);

  const onNodeClick = useCallback((_evt, node) => setSelectedEntity(node.data.entity), []);
  const onPaneClick = useCallback(() => setSelectedEntity(null), []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <span className="loading-text">Loading ownership data…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-screen">
        <span style={{ fontSize: 32 }}>⚠️</span>
        <span>Failed to load data: {error}</span>
      </div>
    );
  }

  return (
    <div className="canvas-area">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.3}
        maxZoom={2}
        attributionPosition="bottom-right"
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="rgba(255,255,255,0.05)" />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(n) => {
            const e = n.data?.entity;
            if (!e) return '#172044';
            if (e.DegreeOfSeparation === 0) return '#0ea5e9';
            if (e.BusinessEntityType === 'Individual') return '#d97706';
            return '#6366f1';
          }}
          maskColor="rgba(11,15,26,0.75)"
          style={{ background: 'rgba(17,24,39,0.9)' }}
        />
      </ReactFlow>

      <SummaryCard data={data} />

      {selectedEntity && (
        <DetailPanel entity={selectedEntity} onClose={() => setSelectedEntity(null)} />
      )}

      <Legend />
    </div>
  );
}
