import { Check, Database, MousePointer2, Pizza, Search, Zap } from 'lucide-react';
import './cable-demo.css';

/** What the visitor of a small pizza shop sees. */
function Front() {
  return (
    <div className="demo-page demo-front">
      <div className="demo-bar" />
      <div className="demo-shop">
        <div>
          <b>Hot pizza</b>
          <i />
          <i />
          <span className="demo-order">
            <em>Order now</em>
            <em>
              Ordered <Check size={15} />
            </em>
          </span>
        </div>
        <Pizza className="demo-pizza" strokeWidth={1.4} />
      </div>
      <MousePointer2 className="demo-pointer" fill="#fff" color="#000" size={26} />
    </div>
  );
}

/** What happens with that order. */
function Back() {
  return (
    <div className="demo-back">
      <span className="demo-from">
        <Pizza size={24} />
        Order
      </span>
      <span className="demo-wire" />
      <Database className="demo-base" size={46} strokeWidth={1.5} />
      <ul>
        {['Order saved', 'Payment checked', 'Email sent'].map((text, i) => (
          <li key={text} style={{ animationDelay: `${0.9 + i * 0.7}s` }}>
            {text} <Check size={16} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The shop opens at once and climbs in the search results. */
function Fast() {
  return (
    <div className="demo-fast">
      <span className="demo-search">
        <Search size={17} />
        <em>pizza near me</em>
      </span>
      <span className="demo-result demo-ours">
        <Pizza size={19} />
        Your shop
        <Zap size={17} fill="currentColor" />
      </span>
      <span className="demo-result" />
      <span className="demo-result" />
    </div>
  );
}

/** One page that takes the width of a laptop, a tablet and a phone. */
function Fits() {
  return (
    <div className="demo-fits">
      <div className="demo-page">
        <div className="demo-bar" />
        <div className="demo-blocks">
          <Pizza size={44} strokeWidth={1.4} />
          <i />
          <i />
          <i />
        </div>
      </div>
      <p>
        <span>Laptop</span>
        <span>Tablet</span>
        <span>Phone</span>
      </p>
    </div>
  );
}

/** One for every service: what it means, in plain words and as a small moving picture. */
const DEMOS = [
  { label: 'What people see and tap', Picture: Front },
  { label: 'What works behind the page', Picture: Back },
  { label: 'Opens fast, found on Google', Picture: Fast },
  { label: 'Fits every screen', Picture: Fits },
];

/** The small screens that the cable feeds. `service` is the one that is on; `live` is when the plug is in. */
export function CableDemos({ service, live }: { service: number; live: boolean }) {
  return (
    <>
      {DEMOS.map(({ label, Picture }, i) => (
        <div key={label} className="cable-demo" data-on={i === service || undefined}>
          <p>{label}</p>
          <div aria-hidden="true" className="demo-screen">
            <Picture />
          </div>
        </div>
      ))}
      <p className="cable-live" data-on={live || undefined} aria-hidden={!live}>
        Your website is live
      </p>
    </>
  );
}
