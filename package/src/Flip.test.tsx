import { render, screen, userEvent } from '@mantine-tests/core';
import { Button } from '@mantine/core';
import React from 'react';
import { Flip, FlipDirection, FlipProps } from './Flip';

describe('Flip', () => {
  it('renders without crashing', () => {
    const { container } = render(
      <Flip>
        <div>
          Pane 1
          <Flip.Target>
            <Button>Flip Back</Button>
          </Flip.Target>
        </div>
        <div>Pane 2</div>
      </Flip>
    );
    expect(container).toBeTruthy();
  });

  it('renders compound components (Flip.Front / Flip.Back)', () => {
    const { container } = render(
      <Flip>
        <Flip.Front>
          <div>Front</div>
        </Flip.Front>
        <Flip.Back>
          <div>Back</div>
        </Flip.Back>
      </Flip>
    );
    expect(container.textContent).toContain('Front');
  });

  it('throws when compound mode has only Flip.Front', () => {
    expect(() =>
      render(
        <Flip>
          <Flip.Front>
            <div>Front</div>
          </Flip.Front>
        </Flip>
      )
    ).toThrow('Flip component requires both Flip.Front and Flip.Back');
  });

  it('throws when compound mode has extra children', () => {
    expect(() =>
      render(
        <Flip>
          <Flip.Front>
            <div>Front</div>
          </Flip.Front>
          <Flip.Back>
            <div>Back</div>
          </Flip.Back>
          <div>Extra</div>
        </Flip>
      )
    ).toThrow('no extra elements allowed');
  });

  it('throws when non-compound mode has wrong number of children', () => {
    expect(() =>
      render(
        <Flip>
          <div>Only one</div>
        </Flip>
      )
    ).toThrow('Flip component must have exactly two children');
  });

  it('disabled prevents toggling via Flip.Target', async () => {
    const onChange = jest.fn();
    render(
      <Flip disabled onChange={onChange}>
        <div>
          Front
          <Flip.Target>
            <button type="button">Toggle</button>
          </Flip.Target>
        </div>
        <div>Back</div>
      </Flip>
    );

    await userEvent.click(screen.getByText('Toggle'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('Flip.Target toggles flip state when not disabled', async () => {
    const onChange = jest.fn();
    render(
      <Flip onChange={onChange}>
        <div>
          Front
          <Flip.Target>
            <button type="button">Toggle</button>
          </Flip.Target>
        </div>
        <div>Back</div>
      </Flip>
    );

    await userEvent.click(screen.getByText('Toggle'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('Flip.Target renders aria-disabled when disabled', () => {
    render(
      <Flip disabled>
        <div>
          Front
          <Flip.Target>
            <button type="button">Toggle</button>
          </Flip.Target>
        </div>
        <div>Back</div>
      </Flip>
    );

    expect(screen.getByText('Toggle')).toHaveAttribute('aria-disabled', 'true');
  });

  it('lazyBack does not render back face initially', () => {
    render(
      <Flip lazyBack>
        <div>Front</div>
        <div>Back Content</div>
      </Flip>
    );

    expect(screen.queryByText('Back Content')).not.toBeInTheDocument();
  });

  it('lazyBack renders back face when controlled flipped={true}', () => {
    render(
      <Flip lazyBack flipped>
        <div>Front</div>
        <div>Back Content</div>
      </Flip>
    );

    expect(screen.getByText('Back Content')).toBeInTheDocument();
  });

  it('defaultFlipped shows back face initially', () => {
    render(
      <Flip defaultFlipped>
        <div>Front</div>
        <div>Back Content</div>
      </Flip>
    );

    expect(screen.getByText('Back Content')).toBeInTheDocument();
  });

  it('calls onBack when flipping to back', async () => {
    const onBack = jest.fn();
    render(
      <Flip onBack={onBack}>
        <div>
          Front
          <Flip.Target>
            <button type="button">Toggle</button>
          </Flip.Target>
        </div>
        <div>Back</div>
      </Flip>
    );

    await userEvent.click(screen.getByText('Toggle'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onFront when flipping back to front', async () => {
    const onFront = jest.fn();
    render(
      <Flip defaultFlipped onFront={onFront}>
        <div>Front</div>
        <div>
          Back
          <Flip.Target>
            <button type="button">Toggle</button>
          </Flip.Target>
        </div>
      </Flip>
    );

    await userEvent.click(screen.getByText('Toggle'));
    expect(onFront).toHaveBeenCalledTimes(1);
  });

  it('root element has aria-live="polite"', () => {
    const { container } = render(
      <Flip>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );

    expect(container.querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it('back face is inert by default and front face is not', () => {
    const { container } = render(
      <Flip>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );

    const frontFace = container.querySelector('[class*="flip-front-face"]');
    const backFace = container.querySelector('[class*="flip-back-face"]');
    expect(frontFace).not.toHaveAttribute('inert');
    expect(backFace).toHaveAttribute('inert');
  });

  it('calls onTransitionEnd once per zero-duration flip with the active face mounted', () => {
    const onTransitionEnd = jest.fn(() => screen.queryByRole('textbox')?.focus());
    const card = (flipped: boolean) => (
      <Flip flipped={flipped} lazyBack duration={0} onTransitionEnd={onTransitionEnd}>
        <div>Front</div>
        <input />
      </Flip>
    );

    const { rerender } = render(card(false));
    expect(onTransitionEnd).not.toHaveBeenCalled();

    rerender(<>{card(true)}</>);
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox')).toHaveFocus();

    rerender(<>{card(true)}</>);
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);

    rerender(<>{card(false)}</>);
    expect(onTransitionEnd).toHaveBeenCalledTimes(2);
  });

  it('ends a zero-duration flip once, even when the callback sets a duration again', async () => {
    const onTransitionEnd = jest.fn();

    function Card() {
      const [duration, setDuration] = React.useState(0);
      return (
        <Flip
          duration={duration}
          onTransitionEnd={() => {
            onTransitionEnd(flipContainer.style.transform);
            setDuration(0.15);
          }}
        >
          <Flip.Target>
            <Button>Show back</Button>
          </Flip.Target>
          <div>Back</div>
        </Flip>
      );
    }

    const { container } = render(<Card />);
    const flipContainer = container.querySelector<HTMLElement>('[class*="flip-container"]')!;
    await userEvent.click(screen.getByText('Show back'));
    expect(onTransitionEnd).toHaveBeenCalledWith('rotateY(-180deg)');

    const event = new Event('transitionend', { bubbles: true });
    Object.defineProperty(event, 'propertyName', { value: 'transform' });
    flipContainer.dispatchEvent(event);
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
  });

  it('finishes an animated flip once when duration changes to zero mid-turn', () => {
    const onTransitionEnd = jest.fn();
    const card = (flipped: boolean, duration: number) => (
      <Flip flipped={flipped} duration={duration} onTransitionEnd={onTransitionEnd}>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );

    const { container, rerender } = render(card(false, 0.45));
    rerender(<>{card(true, 0.45)}</>);
    rerender(<>{card(true, 0)}</>);
    expect(onTransitionEnd).not.toHaveBeenCalled();

    const flipContainer = container.querySelector('[class*="flip-container"]')!;
    const event = new Event('transitionend', { bubbles: true });
    Object.defineProperty(event, 'propertyName', { value: 'transform' });
    flipContainer.dispatchEvent(event);
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
  });

  it('keeps the face of a controlled card when the direction changes', () => {
    const card = (direction: FlipDirection, flipped: boolean) => (
      <Flip flipped={flipped} direction={direction}>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );
    const { container, rerender } = render(card('horizontal', true));
    const flipContainer = container.querySelector<HTMLElement>('[class*="flip-container"]')!;

    rerender(<>{card('vertical', true)}</>);
    expect(flipContainer.style.transform).toBe('rotateX(-180deg)');
    expect(flipContainer.children[0]).toHaveAttribute('inert');

    rerender(<>{card('vertical', false)}</>);
    expect(flipContainer.style.transform).toBe('rotateX(0deg)');
    expect(flipContainer.children[1]).toHaveAttribute('inert');
  });

  it('ends a zero-duration flip once when the direction changes', () => {
    const onTransitionEnd = jest.fn();
    const card = (direction: FlipDirection) => (
      <Flip defaultFlipped direction={direction} duration={0} onTransitionEnd={onTransitionEnd}>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );
    const { rerender } = render(card('horizontal'));
    rerender(<>{card('vertical')}</>);
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
  });

  it('onTransitionEnd fires on transform transition end', () => {
    const onTransitionEnd = jest.fn();
    const { container } = render(
      <Flip onTransitionEnd={onTransitionEnd}>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );

    const flipContainer = container.querySelector('[class*="flip-container"]');
    if (flipContainer) {
      const event = new Event('transitionend', { bubbles: true });
      Object.defineProperty(event, 'propertyName', { value: 'transform' });
      flipContainer.dispatchEvent(event);
    }
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
  });

  it('onTransitionEnd does not fire for non-transform transitions', () => {
    const onTransitionEnd = jest.fn();
    const { container } = render(
      <Flip onTransitionEnd={onTransitionEnd}>
        <div>Front</div>
        <div>Back</div>
      </Flip>
    );

    const flipContainer = container.querySelector('[class*="flip-container"]');
    if (flipContainer) {
      const event = new Event('transitionend', { bubbles: true });
      Object.defineProperty(event, 'propertyName', { value: 'opacity' });
      flipContainer.dispatchEvent(event);
    }
    expect(onTransitionEnd).not.toHaveBeenCalled();
  });

  it('onTransitionEnd does not fire for bubbled transform transitions from children', () => {
    const onTransitionEnd = jest.fn();
    const { container } = render(
      <Flip onTransitionEnd={onTransitionEnd}>
        <div>
          <span className="inner-child">Front</span>
        </div>
        <div>Back</div>
      </Flip>
    );

    const innerChild = container.querySelector('.inner-child');
    if (innerChild) {
      const event = new Event('transitionend', { bubbles: true });
      Object.defineProperty(event, 'propertyName', { value: 'transform' });
      innerChild.dispatchEvent(event);
    }
    expect(onTransitionEnd).not.toHaveBeenCalled();
  });

  it('disabling lazyBack at runtime mounts the back face', () => {
    const { rerender } = render(
      <Flip lazyBack>
        <div>Front</div>
        <div>Back Content</div>
      </Flip>
    );

    expect(screen.queryByText('Back Content')).not.toBeInTheDocument();

    rerender(
      <Flip lazyBack={false}>
        <div>Front</div>
        <div>Back Content</div>
      </Flip>
    );

    expect(screen.getByText('Back Content')).toBeInTheDocument();
  });

  describe('focus', () => {
    const faces = (container: HTMLElement) => ({
      front: container.querySelector<HTMLElement>('[class*="flip-front-face"]')!,
      back: container.querySelector<HTMLElement>('[class*="flip-back-face"]')!,
    });

    const Card = (props: Partial<FlipProps>) => (
      <Flip {...props}>
        <div>
          <input aria-label="On the front" />
          <Flip.Target>
            <button type="button">Show back</button>
          </Flip.Target>
        </div>
        <div>
          <input aria-label="On the back" />
          <Flip.Target>
            <button type="button">Show front</button>
          </Flip.Target>
        </div>
      </Flip>
    );

    it.each([0.8, 0])('follows a keyboard turn in both directions (duration %s)', async (d) => {
      const { container } = render(<Card duration={d} />);
      const { front, back } = faces(container);

      screen.getByText('Show back').focus();
      await userEvent.keyboard('{Enter}');
      expect(back).toHaveFocus();
      expect(front).toHaveAttribute('inert');
      expect(back).not.toHaveAttribute('inert');

      // The window loses the focus and gets it back
      back.dispatchEvent(new FocusEvent('blur'));
      expect(back).toHaveAttribute('tabindex', '-1');

      await userEvent.tab();
      expect(screen.getByLabelText('On the back')).toHaveFocus();
      expect(back).not.toHaveAttribute('tabindex');

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByText('Show back')).toHaveFocus();
      expect(back).toHaveAttribute('inert');
      expect(front).not.toHaveAttribute('inert');
    });

    it('goes to the front face when nothing there opened the back', async () => {
      const { container } = render(<Card defaultFlipped />);
      screen.getByText('Show front').focus();
      await userEvent.keyboard('{Enter}');
      expect(faces(container).front).toHaveFocus();
    });

    it('goes to the front face when the opener can no longer take the focus', () => {
      const card = (flipped: boolean, disabled: boolean) => (
        <Flip flipped={flipped}>
          <button type="button" disabled={disabled}>
            Opener
          </button>
          <button type="button">Closer</button>
        </Flip>
      );
      const { container, rerender } = render(card(false, false));
      screen.getByText('Opener').focus();
      rerender(<>{card(true, false)}</>);
      screen.getByText('Closer').focus();
      rerender(<>{card(false, true)}</>);
      expect(faces(container).front).toHaveFocus();
    });

    it('goes to the front face when the back was opened from outside the card', () => {
      const card = (flipped: boolean) => (
        <>
          <button type="button">Outside</button>
          <Card flipped={flipped} />
        </>
      );
      const { container, rerender } = render(card(false));
      screen.getByText('Show back').focus();
      screen.getByText('Outside').focus();
      rerender(<>{card(true)}</>);
      screen.getByText('Show front').focus();
      rerender(<>{card(false)}</>);
      expect(faces(container).front).toHaveFocus();
    });

    it('forgets the front control when content opened from outside takes it on mount', () => {
      const card = (flipped: boolean) => (
        <>
          <button type="button">Outside</button>
          <Flip flipped={flipped} lazyBack>
            <button type="button">Front control</button>
            {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
            <input autoFocus />
          </Flip>
        </>
      );
      const { container, rerender } = render(card(false));
      screen.getByText('Front control').focus();
      screen.getByText('Outside').focus();
      rerender(<>{card(true)}</>);
      expect(screen.getByRole('textbox')).toHaveFocus();
      rerender(<>{card(false)}</>);
      expect(faces(container).front).toHaveFocus();
    });

    it('leaves the choice to an opener that passes it on', () => {
      const card = (flipped: boolean, redirect: boolean) => (
        <Flip flipped={flipped}>
          <div>
            <input />
            <button
              type="button"
              onFocus={() => redirect && screen.getAllByRole('textbox')[0].focus()}
            >
              Opener
            </button>
          </div>
          <button type="button">Closer</button>
        </Flip>
      );
      const { rerender } = render(card(false, false));
      screen.getByText('Opener').focus();
      rerender(<>{card(true, true)}</>);
      screen.getByText('Closer').focus();
      rerender(<>{card(false, true)}</>);
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('stays where it is when it is outside the card', () => {
      const card = (flipped: boolean) => (
        <>
          <button type="button">Outside</button>
          <Card flipped={flipped} />
        </>
      );
      const { rerender } = render(card(false));
      screen.getByText('Outside').focus();
      rerender(<>{card(true)}</>);
      expect(screen.getByText('Outside')).toHaveFocus();
      rerender(<>{card(false)}</>);
      expect(screen.getByText('Outside')).toHaveFocus();
    });

    it.each([
      ['an effect', React.useEffect],
      ['a layout effect', React.useLayoutEffect],
    ])('leaves the choice to a page that moves it in %s', async (_, useHook) => {
      function Page() {
        const [flipped, setFlipped] = React.useState(false);
        const inputRef = React.useRef<HTMLInputElement>(null);
        useHook(() => {
          if (flipped) {
            inputRef.current?.focus();
          }
        }, [flipped]);
        return (
          <Flip flipped={flipped}>
            <button type="button" onClick={() => setFlipped(true)}>
              Edit
            </button>
            <input ref={inputRef} />
          </Flip>
        );
      }
      render(<Page />);
      screen.getByText('Edit').focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('leaves the choice to content that takes it when it mounts', async () => {
      render(
        <Flip lazyBack>
          <Flip.Target>
            <button type="button">Edit</button>
          </Flip.Target>
          <div>
            {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
            <input autoFocus />
            <Flip.Target>
              <button type="button">Done</button>
            </Flip.Target>
          </div>
        </Flip>
      );
      screen.getByText('Edit').focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('textbox')).toHaveFocus();

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByText('Edit')).toHaveFocus();
    });
  });

  describe('reduced motion', () => {
    const matchMedia = window.matchMedia;

    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        ...matchMedia(query),
        matches: query.includes('prefers-reduced-motion'),
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as typeof window.matchMedia;
    });

    afterEach(() => {
      window.matchMedia = matchMedia;
    });

    it('changes side with no turn and still ends the flip once', async () => {
      const onTransitionEnd = jest.fn();
      const { container } = render(
        <Flip duration={0.8} onTransitionEnd={onTransitionEnd}>
          <Flip.Target>
            <button type="button">Show back</button>
          </Flip.Target>
          <div>Back</div>
        </Flip>
      );
      const root = container.querySelector<HTMLElement>('.mantine-Flip-root')!;
      expect(root.style.getPropertyValue('--flip-transition-duration')).toBe('0s');

      screen.getByText('Show back').focus();
      await userEvent.keyboard('{Enter}');
      expect(onTransitionEnd).toHaveBeenCalledTimes(1);
      expect(container.querySelector('[class*="flip-back-face"]')).toHaveFocus();
    });
  });
});
