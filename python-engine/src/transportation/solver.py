from .schemas import TransportationProblem

from .north_west import north_west_corner
from .minimum_cost import minimum_cost_method
from .vogel import vogel_approximation


INITIAL_SOLUTION_METHODS = {
    "north_west": north_west_corner,
    "minimum_cost": minimum_cost_method,
    "vogel": vogel_approximation,
}


def solve_initial_solution(
    problem: TransportationProblem,
    method: str,
) -> dict:

    algorithm = INITIAL_SOLUTION_METHODS.get(method)

    if algorithm is None:
        available_methods = ", ".join(INITIAL_SOLUTION_METHODS)

        raise ValueError(
            f"Unknown method '{method}'. "
            f"Available methods: {available_methods}."
        )

    result = algorithm(problem)

    return {
        "method": method,
        **result,
    }