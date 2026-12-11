import polib,re,subprocess,sys
p=polib.pofile(sys.argv[1])
ph=lambda s:sorted(re.findall(r"\{\d*\}|%\w|%\(\w+\)\w|<[^>]+>",s))
bad=[e for e in p if e.msgstr and ph(e.msgid)!=ph(e.msgstr)]
vac=[e for e in p if not e.msgstr.strip() and not e.msgstr_plural]
print("entradas",len(p),"traducidas %.1f%%"%(100*len(p.translated_entries())/len(p)),"marcadores distintos",len(bad),"vacías",len(vac),"lote restante",sum(1 for e in p if re.search(r"\blotes?\b",e.msgstr,re.I)))
for e in bad[:15]: print(repr(e.msgid),"=>",repr(e.msgstr))
r=subprocess.run(["msgfmt","--check","-o","/dev/null",sys.argv[1]],capture_output=True,text=True);print("msgfmt",r.returncode,r.stderr[:500])
