import { createWorker, OEM } from 'tesseract.js';
import { ScannedListItem } from '../types';

export interface OcrProgress {
  status: string;
  progress: number; // 0 to 100
}

export interface OcrScanResult {
  items: ScannedListItem[];
  summary: string;
  rawText: string;
  averageConfidence: number;
}

const UNIT_ALIASES: Record<string, string> = {
  kg: 'kg',
  kgs: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  gr: 'g',
  l: 'L',
  lt: 'L',
  ltr: 'L',
  ltrs: 'L',
  liter: 'L',
  liters: 'L',
  litre: 'L',
  litres: 'L',
  ml: 'ml',
  bag: 'bag',
  bags: 'bag',
  sack: 'bag',
  sacks: 'bag',
  bori: 'bag',
  tin: 'tin',
  tins: 'tin',
  box: 'box',
  boxes: 'box',
  pack: 'pack',
  packs: 'pack',
  pkt: 'pack',
  pkts: 'pack',
  packet: 'pack',
  packets: 'pack',
  jar: 'jar',
  jars: 'jar',
  bottle: 'pcs',
  bottles: 'pcs',
  pc: 'pcs',
  pcs: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  nos: 'pcs',
  no: 'pcs',
  dozen: 'pack',
  dz: 'pack',
};

const UNIT_PATTERN = Object.keys(UNIT_ALIASES)
  .sort((a, b) => b.length - a.length)
  .join('|');

const IGNORE_HEADERS = new Set([
  'list',
  'grocery list',
  'ration list',
  'shopping list',
  'order list',
  'items',
  'item',
  'qty',
  'quantity',
  'total',
  'date',
  'name',
  'phone',
  'address',
  'bill',
  'invoice',
  'cash',
  'az & co',
  'aziz & co',
  'aziz&co',
  'aziz&co.',
]);

const SPOKEN_QUANTITIES: [RegExp, string][] = [
  [/\b(?:dedh|dhed)\s+(?=kg|kilo|kilos|l|lt|ltr|litre|liters|litres)\b/gi, '1.5 '],
  [/\b(?:dhai|dhaai)\s+(?=kg|kilo|kilos|l|lt|ltr|litre|liters|litres)\b/gi, '2.5 '],
  [/\b(?:aadha|adha|aadh|half|half a)\s+(?=kg|kilo|kilos|l|lt|ltr|litre|liters|litres)\b/gi, '0.5 '],
  [/\b(?:paav|pav|pao|quarter)\s+(?:kg|kilo)\b/gi, '250 g'],
  [/\b(?:paav|pav|pao|quarter)\s+(?:l|lt|ltr|litre|liter)\b/gi, '250 ml'],
  [/\b(?:ek|one|a)\s+(?=\d|kg|kilo|g|gm|gram|l|lt|ltr|litre|liter|ml|pack|packet|pkt|bag|tin|box|jar|pcs|piece|bottle)\b/gi, '1 '],
  [/\b(?:do|two)\s+(?=\d|kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|tin|tins|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '2 '],
  [/\b(?:teen|tin|three)\s+(?=kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '3 '],
  [/\b(?:char|chaar|four)\s+(?=kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|tin|tins|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '4 '],
  [/\b(?:paanch|panch|five)\s+(?=kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|tin|tins|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '5 '],
  [/\b(?:chhe|che|six)\s+(?=kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|tin|tins|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '6 '],
  [/\b(?:das|ten)\s+(?=kg|kilo|kilos|g|gm|gram|l|lt|ltr|litre|liters|litres|ml|pack|packs|packet|packets|pkt|bag|bags|tin|tins|box|boxes|jar|jars|pcs|piece|pieces|bottle|bottles)\b/gi, '10 '],
];

function normalizeSpokenPhrases(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SPOKEN_QUANTITIES) {
    out = out.replace(pattern, replacement);
  }
  return out
    .replace(/\b(?:please|chahiye|dena|de do|laao|lao|bhi)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeUnit(raw: string): string {
  const clean = raw.toLowerCase().replace(/[^a-z]/g, '');
  return UNIT_ALIASES[clean] || 'pcs';
}

function parseFractionOrNumber(raw: string): number {
  const trimmed = raw
    .trim()
    .replace(/½/g, '0.5')
    .replace(/¼/g, '0.25')
    .replace(/¾/g, '0.75')
    .replace(/,/g, '.');

  const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den > 0) return Number((num / den).toFixed(2));
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function preprocessImageToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not read photo for text detection.'));
    img.onload = () => {
      const maxDim = 1800;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas processing is unavailable in this browser.'));
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      // Gentle grayscale + contrast boost for paper slips in indoor light
      try {
        const imageData = ctx.getImageData(0, 0, width, height);
        const d = imageData.data;
        let minLum = 255;
        let maxLum = 0;

        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
        }

        const range = Math.max(40, maxLum - minLum);
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          let stretched = ((lum - minLum) / range) * 255;
          // Mild S-curve contrast around midtone to crisp ink against paper
          stretched = stretched > 145 ? Math.min(255, stretched * 1.08) : Math.max(0, stretched * 0.88);
          d[i] = stretched;
          d[i + 1] = stretched;
          d[i + 2] = stretched;
        }
        ctx.putImageData(imageData, 0, 0);
      } catch {
        // Fallback to unmodified canvas if pixel manipulation is blocked
      }

      resolve(canvas);
    };
    img.src = dataUrl;
  });
}

function parseGroceryLine(rawLine: string, confidence: number, index: number): ScannedListItem | null {
  let line = rawLine
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (!line || line.length < 2) return null;

  // Strip common bullet or serial numbering: "1.", "2)", "•", "-", "*"
  line = line.replace(/^\s*(?:\d{1,3}\s*[.)\]]\s*|[-*•·✓✔☐☑■□]+\s*)+/, '').trim();
  if (!line || line.length < 2) return null;

  // Skip pure numbers, punctuation, phone numbers, or date lines
  if (!/[a-zA-Z]{2,}/.test(line)) return null;
  if (/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/.test(line) && line.length < 20) return null;
  if (/\+?\d[\d\s-]{8,}\d/.test(line)) return null;

  const lower = line.toLowerCase().replace(/[^a-z\s&]/g, '').trim();
  if (IGNORE_HEADERS.has(lower)) return null;

  // Extract parenthetical note if present
  let notes = '';
  const parenMatch = line.match(/\(([^)]{2,60})\)/);
  if (parenMatch) {
    notes = parenMatch[1].trim();
    line = line.replace(parenMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  let name = line;
  let quantity = 1;
  let unit = 'kg';
  let foundQty = false;
  let foundUnit = false;

  // Pattern 1: Leading qty + unit + name  e.g. "2 kg Atta", "500g Haldi", "1/2 L Oil"
  const leadingRegex = new RegExp(
    `^(\\d+(?:[.,]\\d+)?|\\d+\\s*/\\s*\\d+|½|¼|¾)\\s*(${UNIT_PATTERN})\\b\\s*[-:=xX]?\\s*(.+)$`,
    'i'
  );
  // Pattern 2: Trailing name + qty + unit  e.g. "Basmati Rice - 25 kg", "Sugar 2kg"
  const trailingRegex = new RegExp(
    `^(.+?)\\s*[-:=xX\\s]\\s*(\\d+(?:[.,]\\d+)?|\\d+\\s*/\\s*\\d+|½|¼|¾)\\s*(${UNIT_PATTERN})\\b\\.?$`,
    'i'
  );
  // Pattern 3: Trailing bare number  e.g. "Toor Dal - 5", "Atta 2"
  const trailingNumberRegex = /^([a-zA-Z][a-zA-Z\s&'.-]{1,45}?)\s*[-:=xX]\s*(\d+(?:[.,]\d+)?)$/;
  const trailingSpaceNumberRegex = /^([a-zA-Z][a-zA-Z\s&'.-]{2,40}?)\s+(\d+(?:[.,]\d+)?)$/;

  const lead = line.match(leadingRegex);
  const trail = line.match(trailingRegex);
  const trailNum = line.match(trailingNumberRegex);
  const trailSpaceNum = line.match(trailingSpaceNumberRegex);

  if (trail && trail[1].trim().length >= 2) {
    name = trail[1].trim();
    quantity = parseFractionOrNumber(trail[2]);
    unit = normalizeUnit(trail[3]);
    foundQty = true;
    foundUnit = true;
  } else if (lead && lead[3].trim().length >= 2) {
    quantity = parseFractionOrNumber(lead[1]);
    unit = normalizeUnit(lead[2]);
    name = lead[3].trim();
    foundQty = true;
    foundUnit = true;
  } else if (trailNum && trailNum[1].trim().length >= 2) {
    name = trailNum[1].trim();
    quantity = parseFractionOrNumber(trailNum[2]);
    unit = quantity >= 50 ? 'g' : 'kg';
    foundQty = true;
  } else if (trailSpaceNum && trailSpaceNum[1].trim().length >= 2) {
    name = trailSpaceNum[1].trim();
    quantity = parseFractionOrNumber(trailSpaceNum[2]);
    unit = quantity >= 50 ? 'g' : 'kg';
    foundQty = true;
  }

  // Clean stray trailing punctuation from name
  name = name.replace(/^[\s\-:=.,;|]+|[\s\-:=.,;|]+$/g, '').trim();
  if (!name || name.length < 2) return null;

  // Capitalize neatly if all lowercase
  if (name === name.toLowerCase()) {
    name = name.replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const uncertain = confidence < 74 || (!foundUnit && foundQty) || !foundQty;

  return {
    id: `ocr-${Date.now()}-${index}`,
    name,
    quantity,
    unit,
    notes: notes || (foundQty && !foundUnit ? 'Unit assumed — please confirm' : ''),
    uncertain,
    checked: true,
  };
}

function cleanRawBillText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, '').replace(/^[ \t]+/g, '').replace(/[ \t]{3,}/g, '  '))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function friendlyStatus(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('loading tesseract')) return 'Starting text reader...';
  if (s.includes('initializing')) return 'Preparing reader...';
  if (s.includes('loading language')) return 'Downloading English dictionary (first time only)...';
  if (s.includes('recognizing')) return 'Reading text from your bill photo...';
  return 'Processing your bill...';
}

export async function scanListInBrowser(
  imageDataUrl: string,
  onProgress?: (info: OcrProgress) => void
): Promise<OcrScanResult> {
  onProgress?.({ status: 'Cleaning up photo lighting...', progress: 5 });
  const canvas = await preprocessImageToCanvas(imageDataUrl);

  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    logger: (msg) => {
      if (msg.status) {
        const pct = Math.min(99, Math.max(8, Math.round((msg.progress || 0) * 100)));
        onProgress?.({
          status: friendlyStatus(msg.status),
          progress: pct,
        });
      }
    },
  });

  try {
    await worker.setParameters({
      preserve_interword_spaces: '1',
    });

    const { data } = await worker.recognize(
      canvas,
      { rotateAuto: true },
      { blocks: true, text: true }
    );

    const extractedLines: { text: string; confidence: number }[] = [];

    if (data.blocks && data.blocks.length > 0) {
      for (const block of data.blocks) {
        for (const para of block.paragraphs) {
          for (const line of para.lines) {
            if (line.text && line.text.trim()) {
              extractedLines.push({
                text: line.text.trim(),
                confidence: line.confidence ?? data.confidence ?? 60,
              });
            }
          }
        }
      }
    }

    if (extractedLines.length === 0 && data.text) {
      const fallbackConfidence = data.confidence ?? 60;
      for (const raw of data.text.split(/\r?\n/)) {
        if (raw.trim()) {
          extractedLines.push({ text: raw.trim(), confidence: fallbackConfidence });
        }
      }
    }

    const items: ScannedListItem[] = [];
    let idx = 0;
    for (const line of extractedLines) {
      const parsed = parseGroceryLine(line.text, line.confidence, idx++);
      if (parsed) {
        items.push(parsed);
      }
    }

    const cleanedRawText = cleanRawBillText(
      data.text || extractedLines.map((l) => l.text).join('\n')
    );

    const averageConfidence = Math.round(data.confidence || 0);
    const summary = cleanedRawText
      ? 'Typed text extracted from your photo — review or edit any line directly.'
      : 'No readable text was detected. You can type your bill directly below or send the photo to quote.';

    onProgress?.({ status: 'Done!', progress: 100 });

    return {
      items,
      summary,
      rawText: cleanedRawText,
      averageConfidence,
    };
  } finally {
    await worker.terminate().catch(() => {
      // Safe cleanup ignore
    });
  }
}

export function parseSpokenOrTypedList(rawText: string): ScannedListItem[] {
  const chunks = rawText
    .split(/\r?\n|,|;|\band\b|\baur\b|\bphir\b|\bthen\b/i)
    .map((s) => normalizeSpokenPhrases(s.trim()))
    .filter((s) => s.length >= 2);
  const results: ScannedListItem[] = [];
  let idx = 0;
  for (const chunk of chunks) {
    const parsed = parseGroceryLine(chunk, 95, idx++);
    if (parsed) {
      results.push({ ...parsed, id: `voice-${Date.now()}-${idx}`, uncertain: false, checked: true });
    }
  }
  return results;
}

