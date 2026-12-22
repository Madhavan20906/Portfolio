//go:build js && wasm

// Command cluster exposes the simulator to the page as window.raft.
package main

import (
	"syscall/js"

	"github.com/Madhavan20906/Madhavan20906.github.io/cluster/sim"
)

func main() {
	var all []*sim.Cluster
	fn := func(f func(c *sim.Cluster, a []js.Value) any) js.Func {
		return js.FuncOf(func(_ js.Value, a []js.Value) any { return f(all[a[0].Int()], a[1:]) })
	}
	js.Global().Set("raft", map[string]any{
		"boot": js.FuncOf(func(_ js.Value, a []js.Value) any { // nodes, seed, no fsync, restart ms
			all = append(all, sim.New(a[0].Int(), int64(a[1].Int()), a[2].Bool(), a[3].Int()))
			return len(all) - 1
		}),
		"run": fn(func(c *sim.Cluster, a []js.Value) any {
			for i := a[0].Int(); i > 0; i-- {
				c.Step()
			}
			return c.View()
		}),
		"kill": fn(func(c *sim.Cluster, a []js.Value) any { return c.Kill(a[0].Int()) }),
		"cut":  fn(func(c *sim.Cluster, a []js.Value) any { c.Cut(a[0].Int(), a[1].Int(), a[2].Int()); return nil }),
	})
	select {}
}
