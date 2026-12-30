"""Compile the two prior authoring functions to GLSL ES 3.0. No texture inputs."""
import ast
from pathlib import Path
here=Path(__file__).resolve().parent
old=here.parent/'FlashRegions-20261230'
source=ast.parse((old/'surface.py').read_text(encoding='utf8'))
vectors=set('stone horn edge hide plate cheek shell skin under muzzle eye col low high chip brass'.split())
arithmetic={ast.Add:'+',ast.Sub:'-',ast.Mult:'*',ast.Div:'/',ast.Eq:'==',ast.Lt:'<',ast.Gt:'>',ast.LtE:'<=',ast.GtE:'>='}
def exp(e):
    if isinstance(e,ast.Name):return 'v_'+e.id
    if isinstance(e,ast.Constant):return str(float(e.value))
    if isinstance(e,ast.Tuple):return 'vec3('+','.join(map(exp,e.elts))+')'
    if isinstance(e,ast.UnaryOp):return '(-'+exp(e.operand)+')'
    if isinstance(e,ast.BinOp):
        a,b=exp(e.left),exp(e.right)
        if isinstance(e.op,ast.Mod):return 'mod('+a+','+b+')'
        if isinstance(e.op,ast.Pow):return 'pow(max(0.0,'+a+'),'+b+')'
        return '('+a+arithmetic[type(e.op)]+b+')'
    if isinstance(e,ast.IfExp):return '('+exp(e.test)+'?'+exp(e.body)+':'+exp(e.orelse)+')'
    if isinstance(e,ast.Compare):return '('+exp(e.left)+arithmetic[type(e.ops[0])]+exp(e.comparators[0])+')'
    if isinstance(e,ast.Call):
        name=e.func.attr if isinstance(e.func,ast.Attribute) else e.func.id
        args=list(map(exp,e.args))
        if name=='hypot':return 'length(vec2('+','.join(args)+'))'
        if name in ('min','max'):
            while len(args)>2:args[:2]=[name+'('+args[0]+','+args[1]+')']
        if name=='mul':return '('+args[0]+'*'+args[1]+')'
        name={'atan2':'atan','ramp':'mwRamp','linear':'mix'}.get(name,name)
        return name+'('+','.join(args)+')'
    raise TypeError(ast.dump(e))
def statements(body,pad=' '):
    out=''
    for e in body:
        if isinstance(e,ast.If):
            out+=pad+'if'+exp(e.test)+'{\n'+statements(e.body,pad+' ')+pad+'}'
            if e.orelse:out+='else{\n'+statements(e.orelse,pad+' ')+pad+'}'
            out+='\n'
        elif isinstance(e,ast.Assign):
            target=e.targets[0]
            if isinstance(target,ast.Tuple):
                names=list(map(exp,target.elts))
                if len(names)==13:
                    for name,input in zip(names,'mwP.x mwP.y mwP.z mwN.x mwN.y mwN.z mwC.x mwC.y mwC.z mwMask.x mwMask.y mwMask.z mwMask.w'.split()):
                        out+=pad+name+'='+input+';\n'
                elif len(names)==6:out+=pad+'mwGrain(mwP,mwFoot,'+','.join(names)+');\n'
                elif len(names)==2:out+=pad+'mwMosaic(v_uu,v_vv,v_gap,v_pig);\n'
                else:raise ValueError(names)
            else:out+=pad+exp(target)+'='+exp(e.value)+';\n'
        elif isinstance(e,ast.AugAssign):out+=pad+exp(e.target)+arithmetic[type(e.op)]+'='+exp(e.value)+';\n'
        elif isinstance(e,ast.Return):out+=pad+'return MWResult('+','.join(map(exp,e.value.elts))+');\n'
        else:raise TypeError(ast.dump(e))
    return out
def emit(f):
    names=sorted({node.id for node in ast.walk(f) if isinstance(node,ast.Name) and isinstance(node.ctx,ast.Store)})
    body='MWResult mwEvaluate(float v_biome,float mwFoot){\n'
    for a in names:body+=' '+('vec3' if a in vectors else 'float')+' v_'+a+';\n'
    return body+statements(f.body)+'}\n'
for f in source.body:
    if isinstance(f,ast.FunctionDef) and f.name in ('tortoise','golem'):
        (here/(f.name+'.glsl')).write_text(emit(f),encoding='utf8')
