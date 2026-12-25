import { render } from 'preact';
// style.css trước: lớp da UI (skin.ts) được chèn sau để đè lên kiểu mặc định.
import './ui/style.css';
import './ui/menu.css';
import './ui/opening.css';
import './ui/story.css';
import { App } from './ui/App.tsx';
import { mountBenchOverlay } from './render/bench.ts';

render(<App />, document.getElementById('app')!);
mountBenchOverlay();
