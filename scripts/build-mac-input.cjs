const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
if(process.platform!=='darwin')process.exit(0);
const root=path.resolve(__dirname,'..'),src=path.join(root,'native','macos-input.swift'),out=path.join(root,'native','bin');
fs.mkdirSync(out,{recursive:true});
const target=path.join(out,'deskmuse-input');
try{
 for(const [arch,version] of [['arm64','11.0'],['x86_64','10.15']])execFileSync('xcrun',['--sdk','macosx','swiftc','-swift-version','5','-O','-target',arch+'-apple-macos'+version,src,'-o',target+'-'+arch],{stdio:'inherit'});
 execFileSync('xcrun',['lipo','-create',target+'-arm64',target+'-x86_64','-output',target],{stdio:'inherit'});
 execFileSync('codesign',['--force','--sign','-',target],{stdio:'inherit'});
 fs.chmodSync(target,0o755);for(const arch of ['arm64','x86_64'])fs.unlinkSync(target+'-'+arch);
 console.log('Native macOS input helper compiled, universal binary.');
}catch(e){if(process.argv.includes('--optional')){console.warn('Native macOS input helper unavailable; using compatibility mode. Install Xcode Command Line Tools to compile it.');process.exit(0)}throw e}
