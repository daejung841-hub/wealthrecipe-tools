// CSS brace balance per <style> block (strips comments and strings)
const fs=require('fs');const f=process.argv[2];const s=fs.readFileSync(f,'utf8');
const re=/<style[^>]*>([\s\S]*?)<\/style>/gi;let m,bad=0,i=0;
while((m=re.exec(s))){i++;let css=m[1].replace(/\/\*[\s\S]*?\*\//g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""');
 let d=0,min=0;for(const c of css){if(c==='{')d++;else if(c==='}'){d--;if(d<min)min=d;}}
 const line=s.slice(0,m.index).split('\n').length;
 // nested @media at top-level of @media
 const nest=/@media[^{]*\{\s*@media/.exec(css);
 if(d!==0||min<0||nest){bad++;console.log(`style#${i} line ${line}: depth=${d} min=${min}${nest?' nested-@media':''}`);}}
console.log(bad?`FAIL ${bad} block(s)`:`OK ${i} style blocks balanced`);process.exit(bad?1:0);
