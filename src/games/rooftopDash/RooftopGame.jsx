import LevelGameShell from '../../platform/LevelGameShell'
import RooftopBoard from './RooftopBoard'
import { config } from './config'

export default function RooftopGame(props) {
  return <LevelGameShell gameId="rooftop" title="Rooftop Dash" config={config} Board={RooftopBoard} {...props} />
}
