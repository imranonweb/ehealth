/**
 * Safe, dependency-free parser for structured AI educational responses.
 * Converts markdown headings (## / ###), bullet lists, numbered lists, and
 * inline **bold** / `code` spans into structured objects for React rendering.
 */
import { parseMedications } from './utils';

export function formatPrescriptionForAi(presc) {
  if (!presc) return '';
  const meds = parseMedications(presc.medications);
  const lines = [];

  if (presc.diagnosis) lines.push(`Diagnosis: ${presc.diagnosis}`);
  if (presc.doctor?.full_name) lines.push(`Doctor: ${presc.doctor.full_name}`);
  if (presc.hospital?.name) lines.push(`Facility: ${presc.hospital.name}`);
  if (presc.prescription_date) lines.push(`Date: ${presc.prescription_date}`);

  if (meds.length > 0) {
    lines.push('Medications:');
    meds.forEach((m, idx) => {
      const parts = [m.name, m.dosage, m.frequency, m.duration, m.instructions].filter(Boolean);
      lines.push(`${idx + 1}. ${parts.join(' — ')}`);
    });
  } else if (presc.summary) {
    lines.push(`Prescription Summary: ${presc.summary}`);
  }

  if (presc.clinical_notes) lines.push(`Clinical Notes: ${presc.clinical_notes}`);
  if (presc.instructions) lines.push(`Advice / Instructions: ${presc.instructions}`);

  return lines.join('\n').trim();
}

export function formatReportForAi(report) {
  if (!report) return '';
  const lines = [];
  if (report.test_name) lines.push(`Test: ${report.test_name}`);
  if (report.test_category) lines.push(`Category: ${report.test_category}`);
  if (report.report_date) lines.push(`Date: ${report.report_date}`);

  const structured = Array.isArray(report.test_results) ? report.test_results : [];
  if (structured.length > 0) {
    lines.push('Parameters:');
    structured.forEach((r) => {
      lines.push(`- ${r.parameter}: ${r.value || ''} ${r.unit || ''} (Ref: ${r.referenceRange || 'N/A'}, Flag: ${r.flag || 'Normal'})`.trim());
    });
  }

  if (report.summary) lines.push(`Summary: ${report.summary}`);
  if (report.doctor_notes) lines.push(`Remarks: ${report.doctor_notes}`);

  return lines.join('\n').trim();
}

export function parseInlineTokens(text = '') {
  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens.length ? tokens : [{ type: 'text', value: text }];
}

function flushBlock(blocks, currentBlock) {
  if (!currentBlock) return null;
  if (currentBlock.type === 'paragraph' && currentBlock.text.trim()) {
    blocks.push({ type: 'paragraph', text: currentBlock.text.trim() });
  } else if (currentBlock.items?.length) {
    blocks.push({ type: currentBlock.type, items: currentBlock.items });
  }
  return null;
}

export function parseAiSections(markdown = '') {
  const normalized = String(markdown || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const sections = [];
  let currentSection = { heading: null, blocks: [] };
  let activeBlock = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || /^---+$/.test(line)) {
      activeBlock = flushBlock(currentSection.blocks, activeBlock);
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      activeBlock = flushBlock(currentSection.blocks, activeBlock);
      if (currentSection.heading || currentSection.blocks.length > 0) {
        sections.push(currentSection);
      }
      currentSection = { heading: headingMatch[1].replace(/\*\*/g, '').trim(), blocks: [] };
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (!activeBlock || activeBlock.type !== 'bullets') {
        flushBlock(currentSection.blocks, activeBlock);
        activeBlock = { type: 'bullets', items: [] };
      }
      activeBlock.items.push(bulletMatch[1].trim());
      continue;
    }

    const numberedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (numberedMatch) {
      if (!activeBlock || activeBlock.type !== 'numbered') {
        flushBlock(currentSection.blocks, activeBlock);
        activeBlock = { type: 'numbered', items: [] };
      }
      activeBlock.items.push(numberedMatch[1].trim());
      continue;
    }

    if (!activeBlock || activeBlock.type !== 'paragraph') {
      flushBlock(currentSection.blocks, activeBlock);
      activeBlock = { type: 'paragraph', text: line };
    } else {
      activeBlock.text = `${activeBlock.text} ${line}`;
    }
  }

  flushBlock(currentSection.blocks, activeBlock);
  if (currentSection.heading || currentSection.blocks.length > 0) {
    sections.push(currentSection);
  }

  return sections;
}
