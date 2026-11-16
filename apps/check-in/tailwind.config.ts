import type { Config } from 'tailwindcss';
import preset from '../../packages/shared/tailwind-preset';

const tailwindConfig: Config = {
  presets: [preset as Config],
  content: ['index.html', 'src/**/*.{ts,tsx}', '../../packages/shared/**/*.{ts,tsx}'],
};

export default tailwindConfig;
