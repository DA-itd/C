const hide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none'; };

export function Header() {
  return (
    <header>
      <div className="bar">
        <img className="logo" src="https://raw.githubusercontent.com/DA-itd/web/main/LOGO_tecnm.jpg" alt="TecNM" onError={hide} />
        <div>
          <b>TecNM</b>
          <span>Instituto Tecnológico de Durango</span>
        </div>
        {/* Archivo local en /public: no depende de GitHub raw */}
        <img className="logo end" src="/logo_itdurango.png" alt="Escudo del Instituto Tecnológico de Durango" onError={hide} />
      </div>
    </header>
  );
}
