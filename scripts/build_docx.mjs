import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const MD_PATH = path.resolve('docs/Tai_Lieu_Co_So_Tri_Thuc_Va_Ke_Hoach_De_Tai.md');
const DOCX_PATH = path.resolve('docs/Tai_Lieu_Co_So_Tri_Thuc_Va_Ke_Hoach_De_Tai.docx');
const TMP_DIR = path.resolve('docs/_docx_build_tmp');

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Parse inline markdown: **bold**, *italic*, `code`
function renderRuns(text, baseStyle = {}) {
  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIdx = 0;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIdx) {
      tokens.push({ text: text.slice(lastIdx, m.index), bold: false, italic: false, code: false });
    }
    const raw = m[0];
    if (raw.startsWith('**')) {
      tokens.push({ text: raw.slice(2, -2), bold: true, italic: false, code: false });
    } else if (raw.startsWith('*')) {
      tokens.push({ text: raw.slice(1, -1), bold: false, italic: true, code: false });
    } else if (raw.startsWith('`')) {
      tokens.push({ text: raw.slice(1, -1), bold: false, italic: false, code: true });
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < text.length) {
    tokens.push({ text: text.slice(lastIdx), bold: false, italic: false, code: false });
  }
  if (tokens.length === 0) tokens.push({ text: '', bold: false, italic: false, code: false });

  return tokens
    .map((t) => {
      const rPrParts = [];
      const font = t.code ? 'Consolas' : baseStyle.font || 'Times New Roman';
      rPrParts.push(`<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>`);
      const sz = t.code ? (baseStyle.sz ? baseStyle.sz - 2 : 21) : baseStyle.sz || 24;
      rPrParts.push(`<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`);
      if (t.bold || baseStyle.bold) rPrParts.push('<w:b/><w:bCs/>');
      if (t.italic || baseStyle.italic) rPrParts.push('<w:i/><w:iCs/>');
      if (t.code) {
        rPrParts.push('<w:color w:val="1E3A8A"/>');
        rPrParts.push('<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>');
      } else if (baseStyle.color) {
        rPrParts.push(`<w:color w:val="${baseStyle.color}"/>`);
      }
      return `<w:r><w:rPr>${rPrParts.join('')}</w:rPr><w:t xml:space="preserve">${escXml(t.text)}</w:t></w:r>`;
    })
    .join('');
}

function makeParagraph(text, opts = {}) {
  const {
    spaceBefore = 60,
    spaceAfter = 100,
    line = 276,
    align = null,
    indentLeft = 0,
    hanging = 0,
    bottomBorder = null,
    leftBorder = null,
    fill = null,
    keepNext = false,
    runStyle = {},
  } = opts;

  const pPr = [];
  if (keepNext) pPr.push('<w:keepNext/>');
  pPr.push(`<w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}" w:line="${line}" w:lineRule="auto"/>`);
  if (align) pPr.push(`<w:jc w:val="${align}"/>`);
  if (indentLeft || hanging) {
    const hAttr = hanging ? ` w:hanging="${hanging}"` : '';
    pPr.push(`<w:ind w:left="${indentLeft}"${hAttr}/>`);
  }
  if (bottomBorder || leftBorder) {
    const bParts = [];
    if (bottomBorder) bParts.push(`<w:bottom w:val="single" w:sz="8" w:space="4" w:color="${bottomBorder}"/>`);
    if (leftBorder) bParts.push(`<w:left w:val="single" w:sz="24" w:space="10" w:color="${leftBorder}"/>`);
    pPr.push(`<w:pBdr>${bParts.join('')}</w:pBdr>`);
  }
  if (fill) {
    pPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`);
  }

  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${renderRuns(text, runStyle)}</w:p>`;
}

function makeTable(tableLines) {
  // tableLines[0] = header, tableLines[1] = separator, tableLines[2..] = rows
  const parseRow = (line) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());

  const headers = parseRow(tableLines[0]);
  const dataRows = tableLines.slice(2).map(parseRow);
  const colCount = headers.length;
  const totalWidth = 9360; // ~16.5cm content width on A4
  const colWidth = Math.floor(totalWidth / colCount);

  const gridCols = Array(colCount)
    .fill(0)
    .map(() => `<w:gridCol w:w="${colWidth}"/>`)
    .join('');

  const buildRow = (cells, isHeader) => {
    const tcs = Array(colCount)
      .fill(0)
      .map((_, i) => {
        const val = cells[i] || '';
        const fill = isHeader ? 'DBEAFE' : 'FFFFFF';
        const runStyle = isHeader
          ? { bold: true, sz: 22, color: '1E3A8A' }
          : { sz: 22, color: '1E293B' };
        return `<w:tc>
          <w:tcPr>
            <w:tcW w:w="${colWidth}" w:type="dxa"/>
            <w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>
            <w:tcMar>
              <w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/>
              <w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
            </w:tcMar>
            <w:vAlign w:val="center"/>
          </w:tcPr>
          ${makeParagraph(val, { spaceBefore: 20, spaceAfter: 20, line: 240, runStyle })}
        </w:tc>`;
      })
      .join('');
    const trPr = isHeader ? '<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>';
    return `<w:tr>${trPr}${tcs}</w:tr>`;
  };

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${totalWidth}" w:type="dxa"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:bottom w:val="single" w:sz="8" w:space="0" w:color="1E3A8A"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      </w:tblBorders>
      <w:tblLayout w:type="fixed"/>
    </w:tblPr>
    <w:tblGrid>${gridCols}</w:tblGrid>
    ${buildRow(headers, true)}
    ${dataRows.map((r) => buildRow(r, false)).join('')}
  </w:tbl>
  <w:p><w:pPr><w:spacing w:before="0" w:after="100"/></w:pPr></w:p>`;
}

// Convert markdown lines to WordprocessingML body
const mdLines = fs.readFileSync(MD_PATH, 'utf8').split(/\r?\n/);
const bodyXmlParts = [];

let i = 0;
while (i < mdLines.length) {
  const line = mdLines[i];
  const trimmed = line.trim();

  if (!trimmed) {
    i++;
    continue;
  }

  // Horizontal rule
  if (/^---+$/.test(trimmed)) {
    bodyXmlParts.push(
      '<w:p><w:pPr><w:spacing w:before="80" w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CBD5E1"/></w:pBdr></w:pPr></w:p>'
    );
    i++;
    continue;
  }

  // Markdown Table
  if (trimmed.startsWith('|') && i + 1 < mdLines.length && /^\|[\s:|-]+\|/.test(mdLines[i + 1].trim())) {
    const tblLines = [];
    while (i < mdLines.length && mdLines[i].trim().startsWith('|')) {
      tblLines.push(mdLines[i]);
      i++;
    }
    bodyXmlParts.push(makeTable(tblLines));
    continue;
  }

  // Headings
  if (trimmed.startsWith('# ')) {
    bodyXmlParts.push(
      makeParagraph(trimmed.slice(2).trim(), {
        spaceBefore: 120,
        spaceAfter: 160,
        align: 'center',
        keepNext: true,
        fill: '1E3A8A',
        runStyle: { bold: true, sz: 32, color: 'FFFFFF' },
      })
    );
    i++;
    continue;
  }

  if (trimmed.startsWith('## ')) {
    bodyXmlParts.push(
      makeParagraph(trimmed.slice(3).trim(), {
        spaceBefore: 240,
        spaceAfter: 120,
        keepNext: true,
        bottomBorder: '2563EB',
        runStyle: { bold: true, sz: 28, color: '1E3A8A' },
      })
    );
    i++;
    continue;
  }

  if (trimmed.startsWith('### ')) {
    bodyXmlParts.push(
      makeParagraph(trimmed.slice(4).trim(), {
        spaceBefore: 160,
        spaceAfter: 80,
        keepNext: true,
        runStyle: { bold: true, sz: 25, color: '0F766E' },
      })
    );
    i++;
    continue;
  }

  // Blockquote
  if (trimmed.startsWith('> ')) {
    const qLines = [];
    while (i < mdLines.length && mdLines[i].trim().startsWith('> ')) {
      qLines.push(mdLines[i].trim().slice(2));
      i++;
    }
    bodyXmlParts.push(
      makeParagraph(qLines.join(' '), {
        spaceBefore: 100,
        spaceAfter: 140,
        indentLeft: 240,
        leftBorder: '2563EB',
        fill: 'EFF6FF',
        runStyle: { sz: 23, color: '1E293B' },
      })
    );
    continue;
  }

  // Nested bullet list (  - or    - or   1.)
  const leadSpaces = line.match(/^(\s*)/)[1].length;
  const ulMatch = trimmed.match(/^-\s+(.*)$/);
  const olMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);

  if (ulMatch) {
    const indent = leadSpaces >= 2 ? 720 : 420;
    const bullet = leadSpaces >= 2 ? '◦  ' : '•  ';
    bodyXmlParts.push(
      makeParagraph(bullet + ulMatch[1], {
        spaceBefore: 40,
        spaceAfter: 70,
        indentLeft: indent,
        hanging: 220,
        runStyle: { sz: 24, color: '0F172A' },
      })
    );
    i++;
    continue;
  }

  if (olMatch) {
    const indent = leadSpaces >= 2 ? 720 : 420;
    bodyXmlParts.push(
      makeParagraph(`${olMatch[1]}.  ${olMatch[2]}`, {
        spaceBefore: 50,
        spaceAfter: 80,
        indentLeft: indent,
        hanging: 260,
        runStyle: { sz: 24, color: '0F172A' },
      })
    );
    i++;
    continue;
  }

  // Normal paragraph
  bodyXmlParts.push(
    makeParagraph(trimmed, {
      spaceBefore: 40,
      spaceAfter: 100,
      align: 'both',
      runStyle: { sz: 24, color: '0F172A' },
    })
  );
  i++;
}

// Assemble OOXML package
fs.rmSync(TMP_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(TMP_DIR, '_rels'), { recursive: true });
fs.mkdirSync(path.join(TMP_DIR, 'word', '_rels'), { recursive: true });

fs.writeFileSync(
  path.join(TMP_DIR, '[Content_Types].xml'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
  'utf8'
);

fs.writeFileSync(
  path.join(TMP_DIR, '_rels', '.rels'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  'utf8'
);

fs.writeFileSync(
  path.join(TMP_DIR, 'word', '_rels', 'document.xml.rels'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  'utf8'
);

fs.writeFileSync(
  path.join(TMP_DIR, 'word', 'styles.xml'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
        <w:sz w:val="24"/><w:szCs w:val="24"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>`,
  'utf8'
);

fs.writeFileSync(
  path.join(TMP_DIR, 'word', 'document.xml'),
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXmlParts.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`,
  'utf8'
);

// Zip with forward slashes (strict OOXML standard so Word opens cleanly without warnings)
if (fs.existsSync(DOCX_PATH)) fs.unlinkSync(DOCX_PATH);
const psZipCmd = `
Add-Type -AssemblyName System.IO.Compression;
Add-Type -AssemblyName System.IO.Compression.FileSystem;
$src = '${TMP_DIR.replace(/'/g, "''")}';
$dst = '${DOCX_PATH.replace(/'/g, "''")}';
$zip = [System.IO.Compression.ZipFile]::Open($dst, [System.IO.Compression.ZipArchiveMode]::Create);
try {
  Get-ChildItem -Path $src -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($src.Length + 1).Replace('\\', '/');
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null;
  }
} finally {
  $zip.Dispose();
}
`;
execSync(`powershell -NoProfile -Command "${psZipCmd.replace(/\r?\n/g, ' ').replace(/"/g, '\\"')}"`, { stdio: 'inherit' });

// Clean up temp folder
fs.rmSync(TMP_DIR, { recursive: true, force: true });

const stat = fs.statSync(DOCX_PATH);
console.log(`Created DOCX successfully: ${DOCX_PATH} (${(stat.size / 1024).toFixed(1)} KB)`);
