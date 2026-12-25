P=/tmp/claude-0/s/680284259992/scratchpad/bv/bin/python
for n in lock home; do $P scene.py $n .2 40 $PWD/out/t_$n.png 2>&1 | grep -iE "error|Trace" | grep -v CUEW; done
python3 -c "
from PIL import Image
a,b=[Image.open(f'out/t_{n}.png').convert('RGB') for n in('lock','home')]
c=Image.new('RGB',(a.width*2+20,a.height));c.paste(a,(0,0));c.paste(b,(a.width+20,0));c.save('out/t.png')"
