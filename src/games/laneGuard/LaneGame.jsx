import LevelGameShell from '../../platform/LevelGameShell'
import LaneBoard from './LaneBoard'
import { config } from './config'

export default function LaneGame(props) {
  return <LevelGameShell gameId="lane" title="Lane Guard" config={config} Board={LaneBoard} {...props} />
}
