import LevelGameShell from '../../platform/LevelGameShell'
import LadderBoard from './LadderBoard'
import { config } from './config'

export default function LadderGame(props) {
  return <LevelGameShell gameId="ladder" title="Word Ladder Climb" config={config} Board={LadderBoard} {...props} />
}
