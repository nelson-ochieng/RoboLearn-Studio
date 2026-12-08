// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,it} from 'vitest'
import {Maths} from './studios'

afterEach(cleanup)
it('recalculates Ohm’s law and reports invalid resistance',()=>{
  render(<Maths/>)
  expect(screen.getByText('10.000 mA')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Voltage (V)'),{target:{value:'6'}})
  expect(screen.getByText('20.000 mA')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Resistance (Ω)'),{target:{value:'0'}})
  expect(screen.getByText(/positive resistance/)).toBeTruthy()
})
