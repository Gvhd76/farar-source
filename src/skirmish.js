import { dist, toast } from './shared'
import { dispatch, stepPatrol } from './patrol'
import { disposeModel } from './models'
// At most one ambient call. Use a real squad with the same road, door and
// collision logic as a pursuit. A crime by the player turns it into a pursuit.
export function streetWatch(scene, world, player, foes, remove) {
  let unit = null,
    units,
    group = [],
    clock = 0,
    age = 0,
    delay = 9,
    linger = 0,
    announced = false
  function stop(handOver = false) {
    for (const a of group) {
      a.rival = null
      a.duelDelay = 0
    }
    if (unit) {
      for (const a of unit.crew)
        if (a) {
          a.rival = null
          a.duelDelay = 0
          a.state = null
        }
      unit.incident = false
      if (!handOver) {
        remove((a) => a.squad === unit)
        const i = units.indexOf(unit)
        if (i !== -1) {
          units.splice(i, 1)
          disposeModel(unit.m)
        }
      }
    }
    unit = null
    group = []
    age = linger = 0
    announced = false
    delay = 36 + Math.random() * 39
  }
  function update(dt, wanted, patrol, suspend) {
    if (suspend || wanted) {
      if (unit) stop(!!wanted)
      return
    }
    clock += dt
    delay = Math.max(0, delay - dt)
    if (!unit) {
      if (delay > 0) return
      const locals = foes.filter(
        (a) =>
          (a.role === 'panther' || a.role === 'wolf') &&
          !a.dead &&
          !a.provoked &&
          !a.engage &&
          dist(player, a) < 36,
      )
      if (!locals.length) return
      const focus = locals[0]
      group = locals.filter((a) => a.faction === focus.faction && dist(focus, a) < 21)
      if (group.length < 2) return
      units = patrol
      unit = dispatch(scene, world, units, focus, player.yaw, player)
      if (!unit) {
        delay = 3
        return
      }
      unit.incident = true
    }
    age += dt
    const mob = group.filter((a) => !a.dead && foes.includes(a))
    const cops = unit.crew.filter((a) => a && !a.dead && !a.exit && !a.seated)
    if (group.every((a) => dist(a, player) > 54) || age > 47 || group.some((a) => a.provoked)) {
      stop()
      return
    }
    if (linger > 0 || !mob.length || (unit.crew.length === 2 && unit.crew.every((a) => a?.dead))) {
      for (const a of group.concat(cops)) a.rival = null
      linger += dt
      if (linger > 5.5) stop()
      return
    }
    stepPatrol(unit, mob[0], dt, 2, world, units, clock)
    if (!cops.length) return
    if (!announced) {
      announced = true
      toast('درگیری پلیس و ' + mob[0].faction.title + ' • از تیررس دور شو')
    }
    for (const a of mob.concat(cops)) {
      const rivals = a.role === 'police' ? mob : cops
      const next = rivals.reduce((q, b) => (dist(a, b) < dist(a, q) ? b : q))
      if (!a.rival) a.duelDelay = 0.52 + 0.17 * a.order
      a.rival = next
    }
  }
  return {
    update,
    stop,
    get active() {
      return !!unit
    },
  }
}
