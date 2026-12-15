// A number field can be emptied while typing, and the digit typed next replaces the old number.
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, expect, test } from "vitest"
import { NumberField } from "./controls"

afterEach(cleanup)

function Held() {
  const [n, setN] = useState(1)
  return (
    <>
      <NumberField label="Rinde" value={n} min={1} onValue={setN} />
      <output>{n}</output>
    </>
  )
}

test("deleting the last digit and typing another replaces it", () => {
  render(<Held />)
  const field = screen.getByLabelText<HTMLInputElement>("Rinde")
  fireEvent.focus(field)
  fireEvent.change(field, { target: { value: "" } })
  expect(field.value).toBe("")
  fireEvent.change(field, { target: { value: "3" } })
  expect(field.value).toBe("3")
  expect(screen.getByRole("status").textContent).toBe("3")
})

test("leaving the field blank puts back the last number taken", () => {
  render(<Held />)
  const field = screen.getByLabelText<HTMLInputElement>("Rinde")
  fireEvent.focus(field)
  fireEvent.change(field, { target: { value: "" } })
  fireEvent.blur(field)
  expect(field.value).toBe("1")
})
