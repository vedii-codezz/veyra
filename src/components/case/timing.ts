// The two decisions the scene makes over time, kept apart from WebGL and audio so they can be tested.

// True when frames have averaged under about 28 a second for a whole second. The first moment after a reset is ignored.
export function createGovernor() {
  let time = 0, frames = 0, settle = 1;
  const reset = (wait = 1) => { time = frames = 0; settle = wait; };
  return {
    reset,
    slow(dt: number) {
      dt = Math.min(dt, .25); // so one stall cannot look like a slow device
      if (settle > 0) { settle -= dt; return false; }
      time += dt; frames++;
      if (time < 1) return false;
      const slow = time / frames > .036;
      reset(slow ? .5 : 0);
      return slow;
    },
  };
}

export type Cue = "rustle" | "strings" | "hush";

// Which sounds are due as the camera moves from beat to beat. `x` is where the camera is, `where` is where the scroll is.
export function createCues(start: number) {
  let previous = start, atReceipt = Math.abs(start - 9) < .5;
  return (x: number, where: number) => {
    const due: Cue[] = [];
    if (previous < 9.62 && x >= 9.62) due.push("strings");
    if (previous < 10.22 && x >= 10.22) due.push("hush"); // the camera leaves for the last photo, which turns at 10.52
    if (!atReceipt && Math.abs(x - 9) < .2 && Math.abs(where - x) < .1) { atReceipt = true; due.push("rustle"); }
    else if (Math.abs(x - 9) > .5) atReceipt = false;
    previous = x;
    return due;
  };
}
