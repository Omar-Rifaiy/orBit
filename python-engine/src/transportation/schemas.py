from math import isclose
from typing import Annotated

from pydantic import BaseModel, Field, model_validator, field_validator

# Every numeric value must be finite and non-negative.
NonNegativeNumber = Annotated[
    float,
    Field(ge=0, allow_inf_nan=False),
]


class TransportationProblem(BaseModel):
    """
    Represents a Transportation Problem.

    costs[i][j] = transportation cost from source i to destination j.
    supply[i] = available quantity at source i.
    demand[j] = required quantity at destination j.
    """

    costs: list[list[NonNegativeNumber]] = Field(min_length=1)
    supply: list[NonNegativeNumber] = Field(min_length=1)
    demand: list[NonNegativeNumber] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_problem_dimensions(self):
        number_of_sources = len(self.supply)
        number_of_destinations = len(self.demand)

        # Each source must have one cost for every destination.
        if len(self.costs) != number_of_sources:
            raise ValueError("Number of cost rows must match the number of sources.")

        for row in self.costs:
            if len(row) != number_of_destinations:
                raise ValueError("Each cost row must match the number of destinations.")

        return self

    @property
    def total_supply(self) -> float:
        return sum(self.supply)

    @property
    def total_demand(self) -> float:
        return sum(self.demand)

    @property
    def is_balanced(self) -> bool:
        return isclose(
            self.total_supply,
            self.total_demand,
            rel_tol=1e-9,
            abs_tol=1e-9,
        )


class SteppingStoneRequest(BaseModel):
    problem: TransportationProblem
    initial_allocations: list[list[NonNegativeNumber]] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_allocation_dimensions(self):
        if len(self.initial_allocations) != len(self.problem.supply):
            raise ValueError("Allocation rows must match the number of sources.")

        for row in self.initial_allocations:
            if len(row) != len(self.problem.demand):
                raise ValueError(
                    "Allocation columns must match the number of destinations."
                )

        return self



class InitialSolutionRequest(BaseModel):
    method: str
    problem: TransportationProblem
    optimize: bool = False

    @field_validator("method")
    @classmethod
    def validate_method(cls, value):
        allowed_methods = {
            "north_west",
            "minimum_cost",
            "vogel",
        }

        if value not in allowed_methods:
            raise ValueError(
                "Method must be one of: north_west, minimum_cost, vogel."
            )

        return value