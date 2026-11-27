// server/utils/atsAnalyzer.js - Deterministic PDF/DOCX Structure & Keyword ATS Analyzer
import { createRequire } from 'module';
import JSZip from 'jszip';

const require = createRequire(import.meta.url);
// Import internal implementation directly to avoid pdf-parse's index.js test-file bug
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const COMMON_ATS_KEYWORDS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
  'React', 'React.js', 'Next.js', 'Angular', 'Vue', 'Node.js', 'Express', 'Express.js', 'Django', 'Flask', 'Spring Boot',
  'HTML', 'HTML5', 'CSS', 'CSS3', 'Tailwind CSS', 'Bootstrap', 'Redux', 'GraphQL', 'REST', 'REST API',
  'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Firebase', 'DynamoDB', 'Oracle',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Jenkins', 'GitHub Actions', 'Terraform', 'Linux',
  'Git', 'GitHub', 'Agile', 'Scrum', 'SDLC', 'Jira',
  'Data Structures', 'Algorithms', 'OOP', 'OOPS', 'System Design', 'Microservices',
  'Unit Testing', 'Integration Testing', 'Jest', 'Cypress', 'Selenium', 'PyTest',
  'Machine Learning', 'Deep Learning', 'NLP', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel',
  'Communication', 'Leadership', 'Problem Solving', 'Teamwork'
];

const ATS_SAFE_FONTS = new Set([
  'arial', 'calibri', 'cambria', 'garamond', 'georgia', 'helvetica',
  'times new roman', 'verdana', 'tahoma', 'trebuchet ms', 'inter', 'roboto', 'lato', 'open sans'
]);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsTerm = (text, term) => {
  if (!text || !term) return false;
  const escaped = escapeRegex(term.trim());
  const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
  return regex.test(text);
};

const hasStandardHeadingsInText = (text) => {
  if (!text) return true;
  const lower = text.toLowerCase();
  const hasExperience = /\b(experience|work experience|employment|internship|internships|work history)\b/.test(lower);
  const hasEducation = /\b(education|academic|qualification|qualifications)\b/.test(lower);
  const hasSkills = /\b(skills|technical skills|core competencies|technologies)\b/.test(lower);
  return [hasExperience, hasEducation, hasSkills].filter(Boolean).length >= 2;
};

/**
 * Deterministically inspects PDF or DOCX buffer for text, images, tables, columns, fonts, and headings.
 */
export const inspectResumeDocument = async (buffer, { isPDF = false, isDOCX = false, extractedText = '' } = {}) => {
  const result = {
    text: extractedText || '',
    pageCount: 1,
    isTextSelectable: true,
    hasTables: null,
    hasGraphics: null,
    hasColumns: null,
    usesStandardHeadings: null,
    fontCompatibility: null,
    issues: []
  };

  try {
    if (isPDF && buffer) {
      try {
        const parsed = await pdfParse(buffer);
        result.text = parsed.text || '';
        result.pageCount = parsed.numpages || 1;
        result.isTextSelectable = result.text.replace(/\s+/g, '').length >= 80;
        if (!result.isTextSelectable) {
          result.issues.push('PDF appears to have very little selectable text (possibly scanned/image-based).');
        }
      } catch (pdfErr) {
        console.warn('pdf-parse inspection warning:', pdfErr.message);
      }

      const rawPdf = buffer.toString('latin1');
      if (/\/Subtype\s*\/Image\b/.test(rawPdf)) {
        result.hasGraphics = true;
        result.issues.push('Embedded image/graphic object detected in PDF.');
      } else {
        result.hasGraphics = false;
      }

      if (result.text) {
        result.usesStandardHeadings = hasStandardHeadingsInText(result.text);
        if (!result.usesStandardHeadings) {
          result.issues.push('Standard ATS section headings (e.g., Experience, Education, Skills) were not clearly detected.');
        }
      }
    } else if (isDOCX && buffer) {
      try {
        const zip = await JSZip.loadAsync(buffer);
        const docXmlFile = zip.file('word/document.xml');
        if (docXmlFile) {
          const xml = await docXmlFile.async('string');

          result.hasTables = /<w:tbl[\s>]/.test(xml);
          if (result.hasTables) {
            result.issues.push('Tables detected in DOCX (<w:tbl>), which can confuse older ATS parsers.');
          }

          result.hasGraphics = /<w:drawing[\s>]|<w:pict[\s>]|<v:shape[\s>]/.test(xml);
          if (result.hasGraphics) {
            result.issues.push('Embedded images or shapes detected in DOCX.');
          }

          const colMatch = xml.match(/<w:cols[^>]*w:num="(\d+)"/);
          result.hasColumns = colMatch ? parseInt(colMatch[1], 10) > 1 : false;
          if (result.hasColumns) {
            result.issues.push('Multi-column layout detected in DOCX.');
          }

          const fontMatches = [...xml.matchAll(/w:ascii="([^"]+)"/g)].map(m => m[1].toLowerCase());
          if (fontMatches.length > 0) {
            const hasSafeFont = fontMatches.some(f => ATS_SAFE_FONTS.has(f));
            result.fontCompatibility = hasSafeFont ? 'Good' : 'Fair';
          }
        }
      } catch (docxErr) {
        console.warn('DOCX XML inspection warning:', docxErr.message);
      }

      if (result.text) {
        result.usesStandardHeadings = hasStandardHeadingsInText(result.text);
        if (!result.usesStandardHeadings) {
          result.issues.push('Standard ATS section headings (e.g., Experience, Education, Skills) were not clearly detected.');
        }
      }
    } else if (result.text) {
      result.usesStandardHeadings = hasStandardHeadingsInText(result.text);
    }
  } catch (err) {
    console.warn('Document inspection error:', err.message);
  }

  return result;
};

/**
 * Verifies AI-extracted keywords against actual resume text & job description,
 * and enriches with deterministic keyword matching.
 */
export const verifyAndMergeATSCheck = ({
  aiAtsCheck = {},
  resumeText = '',
  jobDescription = '',
  docInspection = {}
}) => {
  const aiMatched = Array.isArray(aiAtsCheck?.keywordMatch?.matchedKeywords)
    ? aiAtsCheck.keywordMatch.matchedKeywords
    : [];
  const aiMissing = Array.isArray(aiAtsCheck?.keywordMatch?.missingKeywords)
    ? aiAtsCheck.keywordMatch.missingKeywords
    : [];

  const matchedMap = new Map();
  const missingMap = new Map();

  const addUnique = (map, term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!map.has(key)) map.set(key, clean);
  };

  if (resumeText && resumeText.trim().length > 40) {
    // 1. Verify AI-reported keywords against actual resume text
    for (const kw of aiMatched) {
      if (containsTerm(resumeText, kw)) {
        addUnique(matchedMap, kw);
      } else if (!jobDescription || containsTerm(jobDescription, kw)) {
        addUnique(missingMap, kw);
      }
    }

    for (const kw of aiMissing) {
      if (containsTerm(resumeText, kw)) {
        addUnique(matchedMap, kw);
      } else {
        addUnique(missingMap, kw);
      }
    }

    // 2. Deterministic scan of common ATS keywords mentioned in the Job Description
    if (jobDescription && jobDescription.trim().length > 10) {
      for (const kw of COMMON_ATS_KEYWORDS) {
        if (containsTerm(jobDescription, kw)) {
          if (containsTerm(resumeText, kw)) {
            addUnique(matchedMap, kw);
            missingMap.delete(kw.toLowerCase());
          } else if (!matchedMap.has(kw.toLowerCase())) {
            addUnique(missingMap, kw);
          }
        }
      }
    }
  } else {
    aiMatched.forEach((kw) => addUnique(matchedMap, kw));
    aiMissing.forEach((kw) => addUnique(missingMap, kw));
  }

  const matchedKeywords = Array.from(matchedMap.values());
  const missingKeywords = Array.from(missingMap.values()).filter(
    (kw) => !matchedMap.has(kw.toLowerCase())
  );

  const totalKeywords = matchedKeywords.length + missingKeywords.length;
  const keywordScore = totalKeywords > 0
    ? Math.round((matchedKeywords.length / totalKeywords) * 100)
    : (aiAtsCheck?.keywordMatch?.score || 70);

  // Merge deterministic formatting findings with AI visual findings
  const aiFmt = aiAtsCheck?.formatting || {};
  const formatting = {
    hasTables: docInspection.hasTables !== null ? docInspection.hasTables : Boolean(aiFmt.hasTables),
    hasGraphics: docInspection.hasGraphics !== null ? docInspection.hasGraphics : Boolean(aiFmt.hasGraphics),
    hasColumns: docInspection.hasColumns !== null ? docInspection.hasColumns : Boolean(aiFmt.hasColumns),
    usesStandardHeadings: docInspection.usesStandardHeadings !== null
      ? docInspection.usesStandardHeadings
      : (aiFmt.usesStandardHeadings !== undefined ? Boolean(aiFmt.usesStandardHeadings) : true),
    fontCompatibility: docInspection.fontCompatibility || aiFmt.fontCompatibility || 'Good',
    issues: Array.from(new Set([...(docInspection.issues || []), ...(Array.isArray(aiFmt.issues) ? aiFmt.issues : [])]))
  };

  // Compute deterministic formatting score
  let formattingScore = 100;
  if (docInspection.isTextSelectable === false) formattingScore -= 25;
  if (formatting.hasTables) formattingScore -= 15;
  if (formatting.hasGraphics) formattingScore -= 15;
  if (formatting.hasColumns) formattingScore -= 10;
  if (!formatting.usesStandardHeadings) formattingScore -= 15;
  if (String(formatting.fontCompatibility).toLowerCase() === 'poor') formattingScore -= 10;
  formattingScore = Math.max(0, Math.min(100, formattingScore));

  const overallScore = Math.max(
    0,
    Math.min(100, Math.round(keywordScore * 0.65 + formattingScore * 0.35))
  );

  const recommendations = Array.isArray(aiAtsCheck?.recommendations)
    ? [...aiAtsCheck.recommendations]
    : [];

  if (formatting.hasTables && !recommendations.some(r => /table/i.test(r))) {
    recommendations.unshift('Remove tables or text boxes; use a simple single-column layout so ATS parsers read sections in order.');
  }
  if (formatting.hasGraphics && !recommendations.some(r => /image|graphic|photo/i.test(r))) {
    recommendations.unshift('Remove embedded images, icons, or graphics from the resume for maximum ATS compatibility.');
  }
  if (formatting.hasColumns && !recommendations.some(r => /column/i.test(r))) {
    recommendations.unshift('Switch from a multi-column layout to a clean single-column layout.');
  }
  if (missingKeywords.length > 0 && !recommendations.some(r => /keyword/i.test(r))) {
    recommendations.push(`Incorporate missing job-description keywords naturally: ${missingKeywords.slice(0, 6).join(', ')}.`);
  }

  return {
    overallScore,
    keywordScore,
    formattingScore,
    keywordMatch: {
      score: keywordScore,
      matchedKeywords,
      missingKeywords
    },
    formatting,
    recommendations: Array.from(new Set(recommendations))
  };
};
