from fastapi import APIRouter, HTTPException

from .schemas import (
    TransportationProblem,
    SteppingStoneRequest,
    InitialSolutionRequest,
)

from .balancing import balance_problem
from .north_west import north_west_corner
from .minimum_cost import minimum_cost_method
from .vogel import vogel_approximation
from .stepping_stone import stepping_stone
from .solver import solve_initial_solution


router = APIRouter(
    prefix="/api/v1/transportation",
    tags=["Transportation"],
)


# --------------------------------------------------
# Validate Transportation Problem
# --------------------------------------------------

@router.post("/validate")
def validate_problem(problem: TransportationProblem):

    return {
        "status": "success",
        "message": "Transportation problem is valid.",
        "data": {
            "total_supply": problem.total_supply,
            "total_demand": problem.total_demand,
            "is_balanced": problem.is_balanced,
        },
    }


# --------------------------------------------------
# Balance Transportation Problem
# --------------------------------------------------

@router.post("/balance")
def balance_transportation_problem(problem: TransportationProblem):

    result = balance_problem(problem)

    return {
        "status": "success",
        "message": "Transportation problem balanced successfully.",
        "data": {
            "costs": result.costs,
            "supply": result.supply,
            "demand": result.demand,
            "total_supply": result.total_supply,
            "total_demand": result.total_demand,
            "is_balanced": result.is_balanced,
        },
    }


# --------------------------------------------------
# North-West Corner Method
# --------------------------------------------------

@router.post("/solve/north-west")
def solve_north_west_endpoint(problem: TransportationProblem):

    try:
        result = north_west_corner(problem)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    return {
        "status": "success",
        "message": "North-West Corner Method completed successfully.",
        "data": result,
    }


# --------------------------------------------------
# Minimum Cost Method
# --------------------------------------------------

@router.post("/solve/minimum-cost")
def solve_minimum_cost_endpoint(problem: TransportationProblem):

    try:
        result = minimum_cost_method(problem)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    return {
        "status": "success",
        "message": "Minimum Cost Method completed successfully.",
        "data": result,
    }


# --------------------------------------------------
# Vogel's Approximation Method
# --------------------------------------------------

@router.post("/solve/vogel")
def solve_vogel_endpoint(problem: TransportationProblem):

    try:
        result = vogel_approximation(problem)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    return {
        "status": "success",
        "message": "Vogel's Approximation Method completed successfully.",
        "data": result,
    }


# --------------------------------------------------
# Unified Initial Solution Endpoint
# --------------------------------------------------

@router.post("/solve/initial")
def solve_initial_solution_endpoint(request: InitialSolutionRequest):

    try:
        # Step 1: Generate initial solution.
        initial_result = solve_initial_solution(
            request.problem,
            request.method,
        )

        response_data = {
            "initial_solution": initial_result,
            "optimization": {
                "requested": request.optimize,
                "status": "not_requested",
                "message": "Optimization was not requested.",
            },
        }

        # Step 2: Run Stepping Stone if requested.
        if request.optimize:

            if initial_result["is_degenerate"]:
                response_data["optimization"] = {
                    "requested": True,
                    "status": "unavailable",
                    "message": (
                        "The initial solution is degenerate. "
                        "Stepping Stone currently requires a non-degenerate solution."
                    ),
                }

            else:
                optimal_result = stepping_stone(
                    request.problem,
                    initial_result["allocations"],
                )

                initial_cost = initial_result["total_cost"]
                optimal_cost = optimal_result["total_cost"]

                response_data["optimization"] = {
                    "requested": True,
                    "status": "completed",
                    "initial_cost": initial_cost,
                    "optimal_cost": optimal_cost,
                    "cost_saving": initial_cost - optimal_cost,
                    "optimal_solution": optimal_result,
                }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    return {
        "status": "success",
        "message": "Transportation problem solved successfully.",
        "data": response_data,
    }

# --------------------------------------------------
# Stepping Stone Method
# --------------------------------------------------

@router.post("/solve/stepping-stone")
def solve_stepping_stone_endpoint(request: SteppingStoneRequest):

    try:
        result = stepping_stone(
            request.problem,
            request.initial_allocations,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    return {
        "status": "success",
        "message": "Stepping Stone optimization completed successfully.",
        "data": result,
    }