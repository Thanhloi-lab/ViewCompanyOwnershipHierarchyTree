/**
 * validator.js
 * Validates that a parsed JSON object conforms to the CompanyOwnershipHierarchy schema.
 * Returns { valid: boolean, errors: string[] }
 */

export function validateOwnershipHierarchy(json) {
  const errors = [];

  // ── Top-level type ──────────────────────────────────
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return { valid: false, errors: ['Root must be a JSON object.'] };
  }

  const hasOwnerships = Array.isArray(json.Ownerships);
  const hasRelationships = Array.isArray(json.Relationships);

  // ── Ownerships array ────────────────────────────────
  if (!hasOwnerships) {
    errors.push('"Ownerships" must be an array.');
  } else if (json.Ownerships.length === 0) {
    errors.push('"Ownerships" array must not be empty.');
  }

  // ── Relationships array ─────────────────────────────
  if (!hasRelationships) {
    errors.push('"Relationships" must be an array.');
  }

  if (!hasOwnerships || !hasRelationships) {
    return { valid: false, errors };
  }

  // ── Validate each Ownership ─────────────────────────
  const ownershipIds = new Set();

  json.Ownerships.forEach((item, i) => {
    const prefix = `Ownerships[${i}]`;

    if (typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${prefix}: must be an object.`);
      return;
    }

    // UniqueId
    if (item.UniqueId === undefined || item.UniqueId === null || item.UniqueId === '') {
      errors.push(`${prefix}: "UniqueId" is required.`);
    } else {
      const id = String(item.UniqueId);
      if (ownershipIds.has(id)) {
        errors.push(`${prefix}: Duplicate UniqueId "${id}".`);
      } else {
        ownershipIds.add(id);
      }
    }

    // FullName
    if (!item.FullName || typeof item.FullName !== 'string') {
      errors.push(`${prefix}: "FullName" is required and must be a string.`);
    }

    // BusinessEntityType
    if (!item.BusinessEntityType || typeof item.BusinessEntityType !== 'string') {
      errors.push(`${prefix}: "BusinessEntityType" is required and must be a string.`);
    }

    // DegreeOfSeparation
    if (typeof item.DegreeOfSeparation !== 'number') {
      errors.push(`${prefix}: "DegreeOfSeparation" must be a number.`);
    } else if (item.DegreeOfSeparation < 0) {
      errors.push(`${prefix}: "DegreeOfSeparation" must be >= 0.`);
    }

    // DirectOwnershipPercentage
    if (item.DirectOwnershipPercentage == null) {
      item.DirectOwnershipPercentage = 0;
    } else {
      const parsedValue = Number(item.DirectOwnershipPercentage);

      if (isNaN(parsedValue) || String(item.DirectOwnershipPercentage).trim() === '') {
        errors.push(`${prefix}: "DirectOwnershipPercentage" must be a valid number.`);
      } else if (parsedValue < 0 || parsedValue > 100.9) {
        errors.push(`${prefix}: "DirectOwnershipPercentage" must be between 0 and 100.`);
      } else {
        item.DirectOwnershipPercentage = parsedValue;
      }
    }

    // IndirectOwnershipPercentage
    if (item.IndirectOwnershipPercentage == null) {
      item.IndirectOwnershipPercentage = 0;
    } else {
      const parsedValue = Number(item.IndirectOwnershipPercentage);

      if (isNaN(parsedValue) || String(item.IndirectOwnershipPercentage).trim() === '') {
        errors.push(`${prefix}: "IndirectOwnershipPercentage" must be a valid number.`);
      } else if (parsedValue < 0 || parsedValue > 100.9) {
        errors.push(`${prefix}: "IndirectOwnershipPercentage" must be between 0 and 100.`);
      } else {
        item.IndirectOwnershipPercentage = parsedValue;
      }
    }
  });

  // ── Root node check ─────────────────────────────────
  const roots = json.Ownerships.filter(
    (o) => typeof o.DegreeOfSeparation === 'number' && o.DegreeOfSeparation === 0
  );
  if (roots.length === 0) {
    errors.push('No root entity found. At least one Ownership must have "DegreeOfSeparation": 0.');
  } else if (roots.length > 1) {
    errors.push(`Multiple root entities found (${roots.length}). Only one entity with "DegreeOfSeparation": 0 is allowed.`);
  }

  // ── Validate each Relationship ──────────────────────
  json.Relationships.forEach((rel, i) => {
    const prefix = `Relationships[${i}]`;

    if (typeof rel !== 'object' || Array.isArray(rel)) {
      errors.push(`${prefix}: must be an object.`);
      return;
    }

    // ParentUniqueId
    if (rel.ParentUniqueId === undefined || rel.ParentUniqueId === null) {
      errors.push(`${prefix}: "ParentUniqueId" is required.`);
    } else if (!ownershipIds.has(String(rel.ParentUniqueId))) {
      errors.push(`${prefix}: "ParentUniqueId" "${rel.ParentUniqueId}" does not match any Ownership UniqueId.`);
    }

    // TargetUniqueId
    if (rel.TargetUniqueId === undefined || rel.TargetUniqueId === null) {
      errors.push(`${prefix}: "TargetUniqueId" is required.`);
    } else if (!ownershipIds.has(String(rel.TargetUniqueId))) {
      errors.push(`${prefix}: "TargetUniqueId" "${rel.TargetUniqueId}" does not match any Ownership UniqueId.`);
    }

    // Self-reference
    if (
      rel.ParentUniqueId !== undefined &&
      rel.TargetUniqueId !== undefined &&
      String(rel.ParentUniqueId) === String(rel.TargetUniqueId)
    ) {
      errors.push(`${prefix}: "ParentUniqueId" and "TargetUniqueId" must be different (self-reference not allowed).`);
    }

    // SharePercentage
    if (typeof rel.SharePercentage !== 'number') {
      errors.push(`${prefix}: "SharePercentage" must be a number.`);
    } else if (rel.SharePercentage < 0 || rel.SharePercentage > 100) {
      errors.push(`${prefix}: "SharePercentage" must be between 0 and 100.`);
    }
  });

  return { valid: errors.length === 0, errors };
}
