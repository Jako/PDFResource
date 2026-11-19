const fs = require('fs').promises;

// Read package information dynamically from package.json
const packageJson = require('./package.json');
const version = packageJson.version;
const phpversion = packageJson.phpversion;
const modxversion = packageJson.modxversion;
const currentYear = new Date().getFullYear();
const startYear = parseInt(packageJson.startYear) || currentYear;
const yearRange = currentYear > startYear ? `${startYear}-${currentYear}` : `${startYear}`;
const dateStr = new Date().toISOString()
    .split('T')[0];

const copyrightRegex = new RegExp(`Copyright ${startYear}(-\\d{4})? by`, 'g');
const copyrightReplace = `Copyright ${yearRange} by`;
// Own copyright range: after '&copy; ' or ', ', followed by a link (or 'by' and a link) and no later year on that line.
// This skips the ranges of previous authors, e.g. '&copy; 2015 <a>Previous Author</a>, 2015-2025 <a>Treehill Studio</a>'.
const apiRegex = new RegExp(`(?<=&copy; |, )${startYear}(-\\d{4})?(?= (by )?<a )(?![^\\n]*\\b(19|20)\\d{2}\\b)`, 'g');
const apiReplace = yearRange;

let versionParts = version.split('-');
let versionNumber = versionParts[0];
let versionRelease = versionParts[1] || 'pl';
let versionFull = versionNumber + '-' + versionRelease;

// Helper: Replace string/regex in a file
async function replaceInFile(filePath, replacements, message = 'file') {
    try {
        let content = await fs.readFile(filePath, 'utf8');
        replacements.forEach(({ search, replace }) => {
            content = content.replace(search, replace);
        });
        await fs.writeFile(filePath, content, 'utf8');
        console.log(`✓ Updated ${message}: ${filePath}`);
    } catch (e) {
        console.warn(`⚠ Error updating ${filePath}`);
    }
}

async function taskBump() {
    console.log(`Bump (with version ${versionFull} and daterange: ${yearRange})...`);
    const copyrightFiles = [
        'core/components/pdfresource/model/pdfresource/pdfresource.class.php',
        'core/components/pdfresource/src/PDFResource.php'
    ];
    for (const file of copyrightFiles) {
        await replaceInFile(file, [{
            search: copyrightRegex,
            replace: copyrightReplace
        }], 'copyright in');
    }
    await replaceInFile('core/components/pdfresource/src/PDFResource.php', [{
        search: /version = '\d+\.\d+\.\d+-?[0-9a-z]*'/ig,
        replace: `version = '${version}'`
    }], 'version in');
    const docFiles = [
        'zensical.toml',
    ];
    for (const file of docFiles) {
        await replaceInFile(file, [{
            search: apiRegex,
            replace: apiReplace
        }], 'daterange in');
    }
    await replaceInFile('docs/index.md', [{
        search: /[*-] MODX Revolution \d.\d.*/g,
        replace: '* MODX Revolution ' + modxversion + '+'
    }, {
        search: /[*-] PHP (v)?\d.\d.*/g,
        replace: '* PHP ' + phpversion + '+'
    }], 'requirements in');
    await replaceInFile('core/components/pdfresource/composer.json', [{
        search: /"php": "\d.\d.*?"/g,
        replace: '"php": "' + phpversion + '"'
    }, {
        search: /"php": ">=\d.\d.*?"/g,
        replace: '"php": ">=' + phpversion + '"'
    }], 'requirements in');
    await replaceInFile('_build/config.json', [{
        search: /("name": "php",\s*"version": ")>=?[^"]*(")/g,
        replace: '$1>=' + phpversion + '$2'
    }, {
        search: /("name": "modx",\s*"version": ")>=?[^"]*(")/g,
        replace: '$1>=' + modxversion + '$2'
    }], 'requirements in');
    const buildFiles = [
        '_build/config.json',
        'core/components/pdfresource/composer.json',
    ];
    for (const file of buildFiles) {
        await replaceInFile(file, [{
            search: /"version": "\d+\.\d+\.\d+-?[0-9a-z]*"/ig,
            replace: `"version": "${version}"`
        }], 'version in');
    }
}

const action = process.argv[2];
if (action === 'bump') {
    taskBump();
} else {
    // Default: Beides ausführen
    taskBump();
}

console.log('Done!');
