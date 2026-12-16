import { describe, expect, it } from 'vitest';
import { chooseView, fromQuery, toQuery, type View } from './view';

const custom: View = {
  key: 'F#',
  scale: 'modes',
  mode: 'Locrian',
  keep: 'root',
  start: 1,
  show: 'only',
  labels: 'intervals',
  highlights: { root: true, third: false, fifth: true },
  box: 1,
  chord: 5,
  sevenths: true,
  play: 'shape',
  shape: '1-6',
  order: false,
  fingering: 'scale',
};

describe('saved and shared views', () => {
  it('survives a round trip', () => {
    expect(fromQuery(toQuery(custom))).toEqual(custom);
    const none = { ...custom, highlights: { root: false, third: false, fifth: false } };
    expect(fromQuery(toQuery(none))).toEqual(none);
    const blues: View = { ...fromQuery('scale=minor+blues&box=3'), start: 5 };
    expect(blues.box).toBe(3);
    expect(fromQuery(toQuery(blues))).toEqual(blues);
  });

  it('falls back to defaults when values are invalid', () => {
    const defaults = fromQuery('');
    expect(defaults).toMatchObject({ key: 'G', mode: 'Aeolian', start: null });
    expect(
      fromQuery('key=H&scale=<script>&mode=__proto__&start=99&show=&labels=x&highlight=foo&keep=1'),
    ).toEqual(defaults);
    expect(fromQuery('chord=8&shape=0-99&box=9')).toEqual(defaults);
    expect(fromQuery('start=5').start).toBeNull();
    expect(fromQuery('start=0').start).toBe(0);
  });

  it('opens links made before chords and positions were added', () => {
    const old = 'key=D&scale=modes&mode=Dorian&keep=key&show=only&labels=names&highlight=root.fifth';
    expect(fromQuery(old)).toMatchObject({ key: 'D', mode: 'Dorian', show: 'only', chord: null });
  });

  it('prefers a link, and ignores unrelated parameters', () => {
    expect(chooseView('?key=C', 'key=D&mode=Dorian')).toMatchObject({ key: 'C', mode: 'Aeolian' });
    expect(chooseView('?utm_source=x', 'key=D&mode=Dorian')).toMatchObject({ key: 'D', mode: 'Dorian' });
    expect(chooseView('', null)).toEqual(fromQuery(''));
  });
});
