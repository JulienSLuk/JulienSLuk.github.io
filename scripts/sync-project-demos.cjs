// Run from the Portfolio directory: node scripts/sync-project-demos.cjs
// Copies only public frontend assets; no Python, credentials, or databases are bundled.
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
if (!fs.existsSync(path.join(root, 'experience.js'))) throw new Error('Run this script from the Portfolio directory.');
const sourceRoot = path.resolve(root, '..', 'Personal Projects 1');
const projects = [
  {source:'monitoring-platform',slug:'pulsewatch',entry:'dashboard.html',files:['dashboard.css','dashboard.js'],preview:'dashboard-preview.svg',asset:'pulsewatch-preview.svg'},
  {source:'food-donation-platform',slug:'foodshare',entry:'index.html',files:['app.css','app.js'],preview:'preview.svg',asset:'foodshare-preview.svg'}
];
for (const project of projects) {
  const source = path.join(sourceRoot, project.source);
  const destination = path.join(root, 'projects', project.slug);
  fs.mkdirSync(path.join(destination, 'static'), {recursive:true});
  fs.copyFileSync(path.join(source,'static',project.entry), path.join(destination,'index.html'));
  for (const file of project.files) {
    let content = fs.readFileSync(path.join(source,'static',file),'utf8');
    if(file.endsWith('.js')) {
      const flag = "const demo = new URLSearchParams(location.search).has('demo');";
      if(!content.includes(flag)) throw new Error(`Demo flag missing in ${project.source}/${file}`);
      content = content.replace(flag,'const demo = true; // Portfolio sample-data build.');
    }
    fs.writeFileSync(path.join(destination,'static',file),content);
  }
  fs.copyFileSync(path.join(source,project.preview),path.join(root,'assets',project.asset));
  console.log(`Updated ${project.slug} demo and interface preview.`);
}
