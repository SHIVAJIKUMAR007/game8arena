import LevelGameShell from '../../platform/LevelGameShell'
import PixelBoard from './PixelBoard'
import { config } from './config'

export default function PixelGame(props) {
  return <LevelGameShell gameId="pixel" title="Pixel Reveal" config={config} Board={PixelBoard} {...props} />
}
