import LevelGameShell from '../../platform/LevelGameShell'
import SerpentBoard from './SerpentBoard'
import { config } from './config'

export default function SerpentGame(props) {
  return <LevelGameShell gameId="snake" title="Neon Serpent" config={config} Board={SerpentBoard} {...props} />
}
