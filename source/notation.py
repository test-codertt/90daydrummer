# Shared drum-notation primitives -> matplotlib (PDF) and SVG
PATTERNS = {
 1:dict(k=[0,4],s=[2,6]),
 2:dict(k=[0,4,5],s=[2,6]),
 3:dict(k=[0,5],s=[2,6]),
 4:dict(k=[0,4,7],s=[2,6],open=True),
 5:dict(k=[0,3,4],s=[2,6]),
 6:dict(k=[0,1,4],s=[2,6]),
 7:dict(k=[0,1,4,5],s=[2,6]),
 8:dict(k=[0,3,5],s=[2,6]),
 9:dict(k=[0,3,4,7],s=[2,6]),
 10:dict(k=[0,1,3,5],s=[2,6],open=True),
}
COUNT = ["1","+","2","+","3","+","4","+"]

def bar(P, x0, y0, sp, dx, labels=True, beam=1.6, stem=0.5, staff_lw=0.5):
    """Return primitive list for one bar. y grows downward (page coords)."""
    k, s = P["k"], P["s"]
    Y = lambda l: y0 - l*sp
    xs0 = x0 + 4*sp
    X = lambda i: xs0 + i*dx
    xe = X(7) + dx*0.95
    out = []
    for i in range(5): out.append(("line", x0, Y(i), xe, Y(i), staff_lw))
    out.append(("line", x0+0.8*sp, Y(0), x0+0.8*sp, Y(4), 1.6))
    out.append(("line", x0+2.0*sp, Y(0), x0+2.0*sp, Y(4), 1.6))
    r = 0.62*sp
    beam_y = Y(7.6)
    for i in range(8):
        sx = X(i)+0.6*sp
        out.append(("x", X(i), Y(4.5), 0.5*sp))
        out.append(("line", sx, Y(2.5) if i in s else Y(4.5)-0.2*sp, sx, beam_y, stem))
    for a,b in ((0,3),(4,7)):
        out.append(("line", X(a)+0.6*sp, beam_y, X(b)+0.6*sp, beam_y, beam))
    for i in s: out.append(("dot", X(i), Y(2.5), r))
    ybot = Y(-2.8)
    done=set()
    for i in k:
        out.append(("dot", X(i), Y(0.5), r))
        kx = X(i)-0.6*sp
        out.append(("line", kx, Y(0.5), kx, ybot, stem))
    for i in k:
        if i in done: continue
        if i%2==0 and (i+1) in k:
            out.append(("line", X(i)-0.6*sp, ybot, X(i+1)-0.6*sp, ybot, beam)); done.update([i,i+1])
        elif i%2==1:
            kx=X(i)-0.6*sp
            out.append(("line", kx, ybot, kx+1.0*sp, ybot-1.0*sp, 0.9)); done.add(i)
    if labels:
        for i in range(8):
            out.append(("text", X(i), Y(-4.9), COUNT[i], 0 if False else 1, "mid", i%2==0))
    return out, dict(X=X, Y=Y, xe=xe, xs0=xs0)

def bar_full(P, x0, y0, sp, dx, **kw):
    out, g = bar(P, x0, y0, sp, dx, **kw)
    X,Y,xe = g["X"],g["Y"],g["xe"]
    # repeat end
    out += [("line", xe-0.55*sp, Y(0), xe-0.55*sp, Y(4), 0.6), ("line", xe, Y(0), xe, Y(4), 2.0),
            ("dot", xe-1.25*sp, Y(1.5), 0.2*sp), ("dot", xe-1.25*sp, Y(2.5), 0.2*sp)]
    if P.get("open"):
        out.append(("circ", X(7)-0.1*sp, Y(5.9), 0.38*sp))
        out.append(("line", X(0)-0.35*sp, Y(5.9), X(0)+0.35*sp, Y(5.9), 0.9))
        out.append(("line", X(0), Y(5.9)-0.35*sp, X(0), Y(5.9)+0.35*sp, 0.9))
    return out, g

# ---- renderers
def to_svg(prims, fg="#F3F1EA", fs=12, lw_scale=1.0):
    o=[]
    for p in prims:
        t=p[0]
        if t=="line": o.append(f'<line x1="{p[1]:.1f}" y1="{p[2]:.1f}" x2="{p[3]:.1f}" y2="{p[4]:.1f}" stroke="{fg}" stroke-width="{p[5]*lw_scale:.2f}" stroke-linecap="butt"/>')
        elif t=="dot": o.append(f'<ellipse cx="{p[1]:.1f}" cy="{p[2]:.1f}" rx="{p[3]*1.25:.1f}" ry="{p[3]:.1f}" fill="{fg}"/>')
        elif t=="circ": o.append(f'<circle cx="{p[1]:.1f}" cy="{p[2]:.1f}" r="{p[3]:.1f}" fill="none" stroke="{fg}" stroke-width="1.4"/>')
        elif t=="x":
            x,y,s=p[1],p[2],p[3]
            o.append(f'<path d="M{x-s:.1f} {y-s:.1f}L{x+s:.1f} {y+s:.1f}M{x-s:.1f} {y+s:.1f}L{x+s:.1f} {y-s:.1f}" stroke="{fg}" stroke-width="1.8" fill="none"/>')
        elif t=="text":
            o.append(f'<text x="{p[1]:.1f}" y="{p[2]:.1f}" fill="{fg}" font-size="{fs}" text-anchor="middle" font-family="Inter,sans-serif" font-weight="{600 if p[5] else 400}">{p[3]}</text>')
    return "".join(o)

def to_mpl(ax, prims, fs=8, fg="black"):
    from matplotlib.patches import Ellipse, Circle
    for p in prims:
        t=p[0]
        if t=="line": ax.plot([p[1],p[3]],[p[2],p[4]],color=fg,lw=p[5],solid_capstyle="butt")
        elif t=="dot": ax.add_patch(Ellipse((p[1],p[2]),2*p[3]*1.25,2*p[3],color=fg,lw=0))
        elif t=="circ": ax.add_patch(Circle((p[1],p[2]),p[3],fill=False,ec=fg,lw=0.9))
        elif t=="x":
            x,y,s=p[1],p[2],p[3]
            ax.plot([x-s,x+s],[y-s,y+s],color=fg,lw=1.1); ax.plot([x-s,x+s],[y+s,y-s],color=fg,lw=1.1)
        elif t=="text":
            ax.text(p[1],p[2],p[3],fontsize=fs,ha="center",va="center",color=fg,fontweight="bold" if p[5] else "normal")
