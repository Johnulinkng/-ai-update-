const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function startPet() {
  return window.DeskSprite.start({
    mount: '#desk',
    skin: 'cat',
    scale: 0.5,
    lunch: false,
    clock: false,
    accent: '#6c9b8b',
    wanderDelayMs: [24000, 44000],
    wanderFrames: [260, 440],
    messages: { seat: '' },
  });
}

let pet = startPet();

motion.addEventListener('change', () => {
  pet.destroy();
  pet = startPet();
});

window.addEventListener('message', (event) => {
  if (event.source === window.parent && event.data === 'observatory:pet-play') {
    pet.play('喵！看完一条，伸个懒腰。');
  }
});
