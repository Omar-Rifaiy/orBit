from pydantic import BaseModel


class BasicVariable(BaseModel):
    source: int
    destination: int
    quantity: float


class InitialSolution(BaseModel):
    method: str
    allocations: list[list[float]]
    total_cost: float
    basic_variables: list[BasicVariable]
    number_of_basic_variables: int
    expected_basic_variables: int
    is_degenerate: bool
    steps: list[dict]