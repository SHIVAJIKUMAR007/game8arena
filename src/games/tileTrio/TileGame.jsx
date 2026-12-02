import LevelGameShell from '../../platform/LevelGameShell'
import TileBoard from './TileBoard'
import { config } from './config'

export default function TileGame(props) {
  return <LevelGameShell gameId="tiles" title="Tile Trio" config={config} Board={TileBoard} {...props} />
}
