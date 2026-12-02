import LevelGameShell from '../../platform/LevelGameShell'
import GemBoard from './GemBoard'
import { config } from './config'

export default function GemGame(props) {
  return <LevelGameShell gameId="gems" title="Gem Cascade" config={config} Board={GemBoard} {...props} />
}
