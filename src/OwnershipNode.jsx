import { Handle, Position } from '@xyflow/react';

const TYPE_META = {
  root: { emoji: '🏢', label: 'Root Entity' },
  business: { emoji: '🏗️', label: 'Business' },
  individual: { emoji: '👤', label: 'Individual' },
};

function resolveType(entity) {
  if (entity.DegreeOfSeparation === 0) return 'root';
  if (entity.BusinessEntityType === 'Individual') return 'individual';
  return 'business';
}

export default function OwnershipNode({ data, selected }) {
  const { entity, relationType } = data;
  const typeKey = resolveType(entity);
  const { emoji, label } = TYPE_META[typeKey];
  const isRoot = typeKey === 'root';

  return (
    <div className={`ownership-node type-${typeKey}${selected ? ' selected' : ''}`}>
      {/* Connection handles (invisible, just for edges) */}
      {!isRoot && (
        <Handle type="target" position={Position.Top}
          style={{ opacity: 0, pointerEvents: 'none' }} />
      )}
      <Handle type="source" position={Position.Bottom}
        style={{ opacity: 0, pointerEvents: 'none' }} />

      <div className="node-inner">
        {/* ── Header row ── */}
        <div className="node-header">
          <div className="node-avatar">
            <span role="img" aria-label={label}>{emoji}</span>
          </div>
          <div className="node-title">
            <div className="node-name">{entity.FullName}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px', flexWrap: 'wrap' }}>
              <div className="node-type-tag" style={{ margin: 0 }}>{label}</div>
              <div className="node-id-badge">#{entity.UniqueId}</div>
              {relationType && (
                <div className="node-rel-type-badge">{relationType}</div>
              )}
            </div>
          </div>
        </div>

        <div className="node-divider" />

        {/* ── Stats grid ── */}
        <div className="node-stats">
          <div className="node-stat">
            <span className="node-stat-label">Direct Ownership</span>
            <span className={`node-stat-value accent`}>
              {entity.DirectOwnershipPercentage}%
            </span>
          </div>
          <div className="node-stat">
            <span className="node-stat-label">Indirect Ownership</span>
            <span className={`node-stat-value accent`}>
              {entity.IndirectOwnershipPercentage}%
            </span>
          </div>
          <div className="node-stat">
            <span className="node-stat-label">Degree</span>
            <span className="node-stat-value accent">
              {entity.DegreeOfSeparation}
            </span>
          </div>
        </div>

        {/* ── Country strip ── */}
        {entity.CountryCode && (
          <div className="node-country">
            <div className="node-country-dot" />
            <span className="node-stat-value accent">{entity.CountryCode}</span>
            {entity.Nationality && (
              <span style={{ color: 'var(--txt-muted)', marginLeft: 4 }}>
                · {entity.Nationality}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
