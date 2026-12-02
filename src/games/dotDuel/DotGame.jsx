import LevelGameShell from '../../platform/LevelGameShell'
import DotBoard from './DotBoard'
import { config } from './config'

export default function DotGame(props) {
  return <LevelGameShell gameId="dots" title="Dot Duel" config={config} Board={DotBoard} {...props} />
}
